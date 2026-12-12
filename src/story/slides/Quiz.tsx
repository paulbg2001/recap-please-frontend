// from prototype: .s-quiz, enter.quiz, answerQuiz
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { formatDuration, plural } from '../../lib/format';
import type { SlideProps } from '../../types';
import { buzz } from '../../ui/buzz';
import { confetti } from '../../ui/confetti';
import { Display } from '../../ui/Display';
import { Kicker } from '../../ui/Kicker';
import './Quiz.css';

/** ms the wrong pick shakes before the right answer lights up. */
const REVEAL_DELAY = 500;

export function Quiz({ recap }: SlideProps) {
  const { answer, minutes, nights, options } = recap.quiz;
  const [picked, setPicked] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const timer = useRef(0);
  const time = formatDuration(minutes);

  useEffect(() => () => clearTimeout(timer.current), []);

  function pick(option: string, e: MouseEvent<HTMLButtonElement>) {
    if (picked !== null) return;
    setPicked(option);
    if (option !== answer) {
      buzz([30, 40, 30]);
      timer.current = window.setTimeout(() => setRevealed(true), REVEAL_DELAY);
      return;
    }
    setRevealed(true);
    buzz(20);
    const frame = e.currentTarget.closest('[data-app-frame]')?.getBoundingClientRect();
    const r = e.currentTarget.getBoundingClientRect();
    if (frame) confetti(r.left - frame.left + r.width / 2, r.top - frame.top + r.height / 2, 120);
  }

  function stateOf(option: string) {
    if (option === answer) return revealed ? 'right' : '';
    if (option === picked) return 'wrong';
    return revealed ? 'dim' : '';
  }

  return (
    <div className="s-quiz">
      <Kicker className="rise">Quick quiz</Kicker>
      <Display as="h2" className="rise [--d:.1s]">
        Who did you spend the most <span className="text-green">time</span> with?
      </Display>
      <div className="opts">
        {options.map((option, i) => (
          <button
            key={option}
            type="button"
            className={`opt ${stateOf(option)}`}
            style={{ animationDelay: `${.35 + i * .1}s` }}
            data-interactive
            onClick={(e) => pick(option, e)}
          >
            <span>{option}</span>
            <small>{revealed && option === answer ? time : '?'}</small>
          </button>
        ))}
      </div>
      <p className={`sub quiz-res ${revealed ? 'on' : ''}`} aria-live="polite">
        {revealed && (picked === answer ? (
          <><b className="text-green">Called it.</b> {time} with {answer}, across {plural(nights, 'night')}. You know yourself.</>
        ) : (
          <><b className="text-green">Plot twist.</b> It was {answer}: {time}, across {plural(nights, 'night')}. Your camera roll doesn't lie.</>
        ))}
      </p>
    </div>
  );
}
