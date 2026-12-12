// /admin/map (M3): the organizer places stages, activations and sponsor zones on the festival map, with a click.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createPlace, deletePlace, exportPlacesCsv, getAdminPlaces, getFestivalMap, saveFestivalMap, updatePlace, type PlaceInput,
} from '../../api';
import { FestivalMapView } from '../../map/FestivalMapView';
import { CalibrationError, fromCalibration, parseLatLng, residualsMeters, type MapTransform } from '../../map/mapTransform';
import type { FestivalMap, Stage, StageType } from '../../types';
import { useUnsavedChanges } from '../AdminContext';
import { AdminButton, Card, ConfirmInline, Status, TextInput } from '../ui/components';
import { saveFile } from '../ui/download';
import { adminToast } from '../ui/toast';
import { errorMessage, useAdminApi } from '../ui/useAdminApi';
import { CalibrationLayer, CalibrationPanel } from './Calibration';
import { MAX_POINTS, type DraftPoint } from './calibrationRules';
import { FrontLayer, FrontPanel } from './FrontRow';
import { PlaceForm } from './PlaceForm';
import { MeLayer, PlaceLayer, type LayerPlace } from './PlaceLayer';
import { changed, MAX_CORNERS, moveFront, newPlace, problem, toInput, TYPE_LABEL, TYPE_ORDER } from './places';
import './editor.css';

/** front: drawing the selected stage's front row, corner by corner. */
type Mode = 'view' | 'add' | 'calibrate' | 'front';
const NEW = 'new';

function fit(points: FestivalMap['calibration'], map: FestivalMap): { transform: MapTransform | null; error: string | null } {
  try {
    return { transform: fromCalibration(points, map.width, map.height), error: null };
  } catch (e) {
    return { transform: null, error: e instanceof CalibrationError ? e.message : 'This calibration does not fit.' };
  }
}

/** A drag's change to a place: a stage's front row moves with it. */
function withChange(place: PlaceInput, change: Partial<PlaceInput>): PlaceInput {
  const next = { ...place, ...change };
  if (change.lat == null || change.lng == null || !place.front) return next;
  return { ...next, front: moveFront(place.front, change.lat - place.lat, change.lng - place.lng) };
}

export function MapEditor() {
  const load = useAdminApi();
  const saving = useAdminApi();
  const [map, setMap] = useState<FestivalMap | null>(null);
  const [places, setPlaces] = useState<Stage[] | null>(null);
  const [mode, setMode] = useState<Mode>('view');
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<PlaceInput | null>(null);
  const [layers, setLayers] = useState<Record<StageType, boolean>>({ STAGE: true, ACTIVITY: true, SPONSOR_ZONE: true });
  const [calPoints, setCalPoints] = useState<DraftPoint[]>([]);
  const [me, setMe] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const watch = useRef<number | null>(null);
  const [focus, setFocus] = useState<{ x: number; y: number; key: number } | null>(null);
  const [query, setQuery] = useState('');
  const lastMove = useRef<Stage | null>(null);
  const [pendingImage, setPendingImage] = useState<File | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  /** The front row before drawing started, for Cancel. */
  const frontBefore = useRef<PlaceInput['front']>(null);

  useEffect(() => {
    let cancelled = false;
    void load.run(() => Promise.all([getFestivalMap(true), getAdminPlaces()]), "Couldn't load the map.").then((both) => {
      if (cancelled || !both) return;
      setMap(both[0]);
      setPlaces(both[1]);
      // /admin/map?place=12 (from the activations table): that place, selected and centered
      const asked = both[1].find((p) => String(p.id) === new URLSearchParams(location.search).get('place'));
      const t = fit(both[0].calibration, both[0]).transform;
      if (!asked) return;
      setSelected(String(asked.id));
      setDraft(toInput(asked));
      if (t) {
        const p = t.toPixel(asked.lat, asked.lng);
        setFocus({ x: p.x, y: p.y, key: Date.now() });
      }
    });
    return () => { cancelled = true; };
    // Once, on opening the page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => { if (watch.current != null) navigator.geolocation.clearWatch(watch.current); }, []);

  const saved = useMemo(() => (map ? fit(map.calibration, map) : { transform: null, error: null }), [map]);

  // While calibrating, the places preview with the draft points as soon as they fit
  const draftCalibration = useMemo(() => {
    if (!map || mode !== 'calibrate') return null;
    const points = calPoints.flatMap((p) => {
      const ll = parseLatLng(p.text);
      return ll ? [{ x: p.x, y: p.y, ...ll }] : [];
    });
    if (points.length < 3 || points.length !== calPoints.length) return { points, transform: null, residuals: null, error: points.length >= 3 ? null : null };
    const result = fit(points, map);
    return { points, transform: result.transform, error: result.error, residuals: result.transform ? residualsMeters(points, result.transform) : null };
  }, [map, mode, calPoints]);

  const transform = mode === 'calibrate' ? draftCalibration?.transform ?? saved.transform : saved.transform;
  const original = selected && selected !== NEW ? places?.find((p) => String(p.id) === selected) ?? null : null;
  const dirty = draft != null && (selected === NEW || changed(original, draft));
  useUnsavedChanges(dirty);

  const select = useCallback((key: string | null) => {
    if (dirty && key !== selected) {
      adminToast('Save or close the place you are editing first', 'error');
      return false;
    }
    setSelected(key);
    const place = key && key !== NEW ? places?.find((p) => String(p.id) === key) : null;
    setDraft(place ? toInput(place) : null);
    saving.setError(null);
    return true;
  }, [dirty, selected, places, saving]);

  const centerOn = (lat: number, lng: number) => {
    if (!transform) return;
    const p = transform.toPixel(lat, lng);
    setFocus({ x: p.x, y: p.y, key: Date.now() });
  };

  const onMapClick = (pt: { x: number; y: number }) => {
    if (!map || pt.x < 0 || pt.y < 0 || pt.x > map.width || pt.y > map.height) return;
    if (mode === 'calibrate') {
      if (calPoints.length >= MAX_POINTS) return adminToast(`${MAX_POINTS} points is plenty`, 'error');
      setCalPoints([...calPoints, { x: Math.round(pt.x), y: Math.round(pt.y), text: '' }]);
    } else if (mode === 'front' && transform && draft) {
      const corners = draft.front ?? [];
      if (corners.length >= MAX_CORNERS) return adminToast(`${MAX_CORNERS} corners is the most`, 'error');
      const ll = transform.toLatLng(pt.x, pt.y);
      setDraft({ ...draft, front: [...corners, [ll.lat, ll.lng]] });
    } else if (mode === 'add' && transform) {
      if (!select(null)) return;
      const ll = transform.toLatLng(pt.x, pt.y);
      setSelected(NEW);
      setDraft(newPlace(ll.lat, ll.lng));
      setMode('view');
    } else if (selected && !dirty) {
      select(null);
    }
  };

  const replaceIn = (list: Stage[], place: Stage) => list.map((p) => (p.id === place.id ? place : p));

  const savePlace = async () => {
    if (!draft) return false;
    const wrong = problem(draft);
    if (wrong) {
      saving.setError(wrong);
      return false;
    }
    const input = toInput(draft);
    const done = await saving.run(() => (selected === NEW ? createPlace(input) : updatePlace(Number(selected), input)));
    if (!done) return false;
    setPlaces((list) => (selected === NEW ? [...(list ?? []), done] : replaceIn(list ?? [], done)));
    setSelected(String(done.id));
    setDraft(toInput(done));
    adminToast(selected === NEW ? `${done.name} added` : 'Saved');
    return true;
  };

  const startFront = () => {
    if (!draft) return;
    frontBefore.current = draft.front ?? null;
    saving.setError(null);
    setMode('front');
  };

  const saveFront = async () => {
    if (await savePlace()) setMode('view');
  };

  const cancelFront = () => {
    setDraft((d) => (d ? { ...d, front: frontBefore.current } : d));
    saving.setError(null);
    setMode('view');
  };

  const removePlace = async () => {
    if (!selected || selected === NEW) return;
    const id = Number(selected);
    const ok = await saving.run(async () => { await deletePlace(id); return true; });
    if (!ok) return;
    setPlaces((list) => (list ?? []).filter((p) => p.id !== id));
    setSelected(null);
    setDraft(null);
    adminToast('Deleted');
  };

  // Dragging a circle: the first move selects it, every move updates the draft, letting go saves
  const onPreview = (key: string, change: Partial<PlaceInput>) => {
    if (key !== selected) {
      if (dirty) return;
      const place = places?.find((p) => String(p.id) === key);
      if (!place) return;
      setSelected(key);
      setDraft(withChange(toInput(place), change));
      return;
    }
    setDraft((d) => (d ? withChange(d, change) : d));
  };

  const onCommit = async (key: string) => {
    if (key === NEW || !draft) return;
    const before = places?.find((p) => String(p.id) === key);
    const wrong = problem(draft);
    if (wrong) return saving.setError(wrong);
    const done = await saving.run(() => updatePlace(Number(key), toInput(draft)));
    if (!done) {
      if (before) setDraft(toInput(before));
      return;
    }
    lastMove.current = before ?? null;
    setPlaces((list) => replaceIn(list ?? [], done));
    setDraft(toInput(done));
    adminToast('Saved');
  };

  // Ctrl+Z: the last move or resize goes back, and is saved
  useEffect(() => {
    const undo = async (e: KeyboardEvent) => {
      if (!(e.key === 'z' && (e.ctrlKey || e.metaKey)) || e.shiftKey) return;
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return;
      const before = lastMove.current;
      if (!before) return;
      e.preventDefault();
      lastMove.current = null;
      try {
        const done = await updatePlace(before.id, toInput(before));
        setPlaces((list) => replaceIn(list ?? [], done));
        if (selected === String(done.id)) setDraft(toInput(done));
        adminToast(`Undone: ${done.name} is back`);
      } catch (err) {
        adminToast(errorMessage(err), 'error');
      }
    };
    window.addEventListener('keydown', undo);
    return () => window.removeEventListener('keydown', undo);
  }, [selected]);

  const startCalibration = () => {
    if (!map || !select(null)) return;
    setCalPoints(map.calibration.map((p) => ({ x: p.x, y: p.y, text: `${p.lat}, ${p.lng}` })));
    setMode('calibrate');
  };

  const saveCalibration = async () => {
    if (!draftCalibration?.transform) return;
    const done = await saving.run(() => saveFestivalMap(null, draftCalibration.points));
    if (!done) return;
    setMap(done);
    setMode('view');
    adminToast('Calibration saved');
  };

  const chooseImage = async (file: File | null) => {
    if (!file || !map) return;
    let size: { width: number; height: number } | null = null;
    try {
      const bmp = await createImageBitmap(file);
      size = { width: bmp.width, height: bmp.height };
      bmp.close();
    } catch {
      return adminToast("This image can't be read. Use a PNG or JPEG.", 'error');
    }
    // Same size: the calibration still fits. Another size: it would be wrong, so it goes, after asking
    if (size.width === map.width && size.height === map.height) void uploadImage(file, map.calibration);
    else setPendingImage(file);
  };

  const uploadImage = async (file: File, calibration: FestivalMap['calibration']) => {
    setPendingImage(null);
    const done = await saving.run(() => saveFestivalMap(file, calibration));
    if (!done) return adminToast(saving.error ?? "Couldn't upload the map", 'error');
    setMap(done);
    adminToast(calibration.length ? 'Map replaced' : 'Map replaced: calibrate it again');
  };

  const toggleMe = () => {
    if (watch.current != null) {
      navigator.geolocation.clearWatch(watch.current);
      watch.current = null;
      setMe(null);
      return;
    }
    if (!('geolocation' in navigator)) return adminToast('This browser has no location', 'error');
    watch.current = navigator.geolocation.watchPosition(
      (pos) => {
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
        setMe((before) => {
          if (!before) centerOn(here.lat, here.lng);
          return here;
        });
      },
      () => {
        adminToast('Location is off for this page', 'error');
        if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
        watch.current = null;
      },
      { enableHighAccuracy: true },
    );
  };

  const download = async () => {
    try {
      saveFile(await exportPlacesCsv(), 'stages.csv');
    } catch (e) {
      adminToast(errorMessage(e), 'error');
    }
  };

  if (load.error) return <Status text={load.error} />;
  if (!map || !places) return <Status text="Loading the map…" />;

  const shown: LayerPlace[] = places
    .filter((p) => layers[p.type])
    .map((p) => (String(p.id) === selected && draft ? { ...draft, key: selected } : { ...toInput(p), key: String(p.id) }));
  if (selected === NEW && draft) shown.push({ ...draft, key: NEW });

  const q = query.trim().toLowerCase();
  const listed = places.filter((p) => !q || p.name.toLowerCase().includes(q) || (p.sponsor ?? '').toLowerCase().includes(q));

  return (
    <div className="map-editor">
      <div className="map-toolbar">
        <AdminButton variant={mode === 'add' ? 'primary' : 'secondary'} disabled={!saved.transform || mode === 'calibrate' || mode === 'front'}
          title={saved.transform ? undefined : 'Calibrate the map first'} onClick={() => setMode(mode === 'add' ? 'view' : 'add')}>
          {mode === 'add' ? 'Click the map…' : '+ Add place'}
        </AdminButton>
        <AdminButton variant={mode === 'calibrate' ? 'primary' : 'secondary'} disabled={mode === 'front'}
          onClick={() => (mode === 'calibrate' ? setMode('view') : startCalibration())}>
          {mode === 'calibrate' ? 'Calibrating…' : 'Calibrate'}
        </AdminButton>
        <span className="map-layers" role="group" aria-label="Show on the map">
          {TYPE_ORDER.map((t) => (
            <label key={t} className={`map-layer ${t.toLowerCase()}`}>
              <input type="checkbox" checked={layers[t]} onChange={(e) => setLayers({ ...layers, [t]: e.target.checked })} />
              {TYPE_LABEL[t]}s
            </label>
          ))}
        </span>
        <span className="ml-auto flex flex-wrap gap-2">
          <AdminButton variant="secondary" disabled={!saved.transform} onClick={toggleMe}>{me ? "Stop: I'm here" : "I'm here"}</AdminButton>
          <AdminButton variant="secondary" busy={saving.busy && !draft && mode !== 'calibrate'} onClick={() => imageInput.current?.click()}>Replace image</AdminButton>
          <AdminButton variant="secondary" onClick={() => void download()}>Export CSV</AdminButton>
        </span>
        <input ref={imageInput} type="file" accept="image/png,image/jpeg" className="sr-only"
          onChange={(e) => { void chooseImage(e.target.files?.[0] ?? null); e.target.value = ''; }} />
      </div>

      {pendingImage && (
        <ConfirmInline question="This image has another size: the calibration has to be done again. Replace it?" confirmLabel="Replace"
          onConfirm={() => void uploadImage(pendingImage, [])}>
          {(ask) => <AutoAsk ask={ask} onCancel={() => setPendingImage(null)} />}
        </ConfirmInline>
      )}

      {!saved.transform && mode !== 'calibrate' && (
        <div className="map-banner">
          <span>Calibrate the map once to place things by GPS: click a few spots and paste their coordinates.</span>
          <AdminButton onClick={startCalibration}>Calibrate</AdminButton>
        </div>
      )}

      <div className="map-body">
        <FestivalMapView src={map.imageUrl ?? ''} width={map.width} height={map.height} focus={focus}
          picking={mode !== 'view'} onMapClick={onMapClick} className="map-canvas" label="Festival map editor">
          {transform && (
            <FrontLayer places={shown} transform={transform} editing={mode === 'front' ? selected : null}
              onMoveCorner={(i, lat, lng) => setDraft((d) => (d?.front ? { ...d, front: d.front.map((c, j) => (j === i ? [lat, lng] : c)) } : d))} />
          )}
          {transform && (
            <PlaceLayer places={shown} transform={transform} selected={selected} editable={mode === 'view'}
              onSelect={(key) => { if (select(key)) { const p = shown.find((s) => s.key === key); if (p) centerOn(p.lat, p.lng); } }}
              onPreview={onPreview} onCommit={(key) => void onCommit(key)} />
          )}
          {mode === 'calibrate' && <CalibrationLayer points={calPoints} residuals={draftCalibration?.residuals ?? null} />}
          {me && transform && <MeLayer me={me} transform={transform} />}
        </FestivalMapView>

        <Card className="map-panel">
          {mode === 'calibrate' ? (
            <CalibrationPanel points={calPoints} residuals={draftCalibration?.residuals ?? null}
              fitError={draftCalibration?.error ?? null} busy={saving.busy} error={saving.error}
              onChange={setCalPoints} onSave={() => void saveCalibration()} onCancel={() => setMode('view')} />
          ) : mode === 'front' && draft ? (
            <FrontPanel stage={draft.name || 'New stage'} corners={draft.front ?? []} busy={saving.busy} error={saving.error}
              onChange={(front) => setDraft({ ...draft, front })} onSave={() => void saveFront()} onCancel={cancelFront} />
          ) : draft ? (
            <PlaceForm draft={draft} isNew={selected === NEW} dirty={dirty} busy={saving.busy} error={saving.error}
              onDrawFront={saved.transform ? startFront : null}
              onChange={setDraft} onSave={() => void savePlace()} onDelete={() => void removePlace()}
              onCancel={() => { setSelected(null); setDraft(null); saving.setError(null); }} />
          ) : (
            <PlaceList places={listed} query={query} onQuery={setQuery} calibrated={!!saved.transform}
              onPick={(p) => { if (select(String(p.id))) centerOn(p.lat, p.lng); }} />
          )}
        </Card>
      </div>
    </div>
  );
}

/** Opens the confirmation at once: the question comes from choosing a file, not from a button. */
function AutoAsk({ ask, onCancel }: { ask: () => void; onCancel: () => void }) {
  useEffect(() => { ask(); }, [ask]);
  return <AdminButton variant="secondary" onClick={onCancel}>Keep the current map</AdminButton>;
}

function PlaceList({ places, query, onQuery, calibrated, onPick }: {
  places: Stage[]; query: string; onQuery: (q: string) => void; calibrated: boolean; onPick: (p: Stage) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <TextInput data-admin-search type="search" placeholder="Search places  ( / )" value={query}
        onChange={(e) => onQuery(e.target.value)} aria-label="Search places" />
      {TYPE_ORDER.map((type) => {
        const group = places.filter((p) => p.type === type);
        if (!group.length) return null;
        return (
          <div key={type}>
            <p className="admin-kicker mb-2">{TYPE_LABEL[type]}s · {group.length}</p>
            <ul className="flex flex-col gap-1">
              {group.map((p) => (
                <li key={p.id}>
                  <button type="button" className="map-list-item" onClick={() => onPick(p)}>
                    <span className={`map-dot ${p.type.toLowerCase()}`} />
                    <span className="min-w-0 flex-1 truncate font-bold">{p.name}</span>
                    {p.tokens ? <span className="text-green">+{p.tokens}</span> : null}
                    {p.opensAt && <span className="text-mute">{p.opensAt}–{p.closesAt}</span>}
                    {p.active === false && <span className="text-mute">hidden</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {!places.length && <p className="text-mute">{query ? `Nothing matches “${query}”.` : 'No places yet: “+ Add place”, then click the map.'}</p>}
      {!calibrated && places.length > 0 && <p className="text-[.85em] text-mute">Not on the map yet: calibrate it to see them.</p>}
    </div>
  );
}
