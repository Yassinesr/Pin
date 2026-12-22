import {wordmark} from './symbols.js';
/** Account access lets learners return to their practice on another device. */
export type AccountMode='sign-in'|'sign-up'|'forgot'|'reset';

export function accountView(mode:AccountMode,message:string,failed:boolean):string{
 const recovery=mode==='forgot'||mode==='reset';
 const newPassword=mode==='sign-up'||mode==='reset';
 const heading={'sign-in':'Sign in to Pīn','sign-up':'Create your Pīn account',forgot:'Reset your password',reset:'Choose a new password'}[mode];
 const submit={'sign-in':'Sign in','sign-up':'Create account',forgot:'Send reset link',reset:'Save password'}[mode];
 return `<main class="training account-view">
  <header class="taskbar">${wordmark}</header>
  <div class="pano" aria-hidden="true"></div>
  <h1 tabindex="-1">${heading}</h1>
  <p>${recovery?(mode==='reset'?'Choose a password to use across your devices.':'Enter your email to get a reset link.'):'Save your practice and pick up where you left off on any device.'}</p>
  <form id="account-form">
   ${mode==='reset'?'':'<label>Email<input type="email" name="email" autocomplete="email" required maxlength="254"></label>'}
   ${mode==='forgot'?'':`<label>${mode==='reset'?'New password':'Password'}<input type="password" name="password"
     autocomplete="${newPassword?'new-password':'current-password'}" ${newPassword?'minlength="12"':''} maxlength="128" required></label>`}
   ${newPassword?'<small>Use at least 12 characters.</small>':''}
   <button class="primary" type="submit">${submit}</button>
  </form>
  <p id="account-message" role="${failed?'alert':'status'}">${message}</p>
  ${mode==='sign-in'?'<button class="secondary" type="button" data-action="account-forgot">Forgot password?</button><button class="secondary" type="button" data-action="account-preview">Try the café conversation</button>':''}
  <button class="secondary" type="button" data-action="account-switch">${recovery||mode==='sign-up'?'Back to sign in':'Create an account'}</button>
 </main>`;
}
