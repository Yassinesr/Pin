import type {Sound} from '../../packages/learning-engine/speaking.js';
import {icon} from './symbols.js';

export const audioModes = {
  speak: {title:'With speaking', detail:'Listen and practice replies aloud. Recording is optional.'},
  listen: {title:'Listen only', detail:'Hear Mandarin and answer on screen. No speaking.'},
  quiet: {title:'Quiet', detail:'Read and answer on screen. No sound or speaking.'}
} satisfies Record<Sound, {title:string; detail:string}>;

export function mixControls(current:Sound, setup=false){
  const modes:Sound[]=['speak','listen','quiet'];
  const choices=modes.map(mode=>{
    const {title}=audioModes[mode];
    const label=icon(mode)+'<span>'+title+'</span>';
    return setup
      ? `<label><input type="radio" name="environment" value="${mode}" ${mode===current?'checked':''} aria-describedby="mix-detail">${label}</label>`
      : `<button data-action="sound-${mode}" aria-pressed="${current===mode}" aria-describedby="mix-detail">${label}</button>`;
  });
  return `<fieldset class="mix-controls">
    <legend class="${setup?'':'visually-hidden'}">Audio in your daily mix</legend>
    <div class="sound-options">${choices.join('')}</div>
    <p class="mode-description" id="mix-detail" aria-live="polite">${audioModes[current].detail}</p>
  </fieldset>`;
}
