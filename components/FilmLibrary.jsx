'use client';

import { useId, useState } from 'react';
import FilmAccordion from './FilmAccordion';

export default function FilmLibrary({ indianFilms, worldFilms }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className={'story-film-library' + (open ? ' is-open' : '')}>
      <button
        type="button"
        className="story-film-library-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(previous => !previous)}
      >
        <span>More films that stayed with me</span>
        <small>10 films · Indian & world cinema</small>
        <span className="story-film-library-icon" aria-hidden="true">+</span>
      </button>
      <div id={panelId} className="story-film-library-panel" aria-hidden={!open} inert={!open}>
        <div className="story-film-library-content">
          <div className="story-film-collections">
            <div className="story-film-column">
              <div className="story-film-list-head">
                <span>01 / INDIA</span>
                <h3>Indian classics.</h3>
              </div>
              {indianFilms.map(film => <FilmAccordion key={film.title} film={film} />)}
            </div>
            <div className="story-film-column">
              <div className="story-film-list-head">
                <span>02 / WORLD CINEMA</span>
                <h3>World cinema.</h3>
              </div>
              {worldFilms.map(film => <FilmAccordion key={film.title} film={film} />)}
            </div>
          </div>
          <p className="story-film-afterthought">These are acclaimed films worth exploring, not a ranking of everything I've watched.</p>
        </div>
      </div>
    </div>
  );
}
