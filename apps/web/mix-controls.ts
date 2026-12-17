import type {Sound} from '../../packages/learning-engine/speaking.js';
import {icon} from './symbols.js';

export const audioModes = {
  speak: {title:'Listen + speak', detail:'Hear the situation, then try a reply aloud. Your microphone stays off unless you choose to record.'},
  listen: {title:'Listen + choose', detail:'Hear Mandarin, then answer on screen. No speaking is required.'},
  quiet: {title:'Read + choose', detail:'Read the situation and answer on screen. No audio or speaking.'}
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
