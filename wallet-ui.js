import { observeSharedAccount, signInToSharedAccount, observeSharedBalance, mountEmailAuthControls } from './shared-wallet.js';
const balanceEl = document.getElementById('shared-wallet-balance');
const statusEl = document.getElementById('shared-wallet-status');
const loginButton = document.getElementById('shared-wallet-login');
mountEmailAuthControls(loginButton, statusEl);
let stopBalance;
observeSharedAccount((account) => {
  if (stopBalance) stopBalance();
  if (!account) { loginButton.textContent = 'Googleでログイン'; balanceEl.textContent = 'ログインすると残高を確認できます。'; return; }
  loginButton.textContent = `Google接続済み：${account.displayName}`;
  stopBalance = observeSharedBalance(account.uid, (balance) => {
    balanceEl.textContent = balance === null ? '残高を読み込めません' : `${balance.toLocaleString('ja-JP')}円`;
  }, (error) => { statusEl.textContent = error.message; });
});
loginButton.addEventListener('click', async () => {
  try { await signInToSharedAccount(); statusEl.textContent = 'Googleアカウントに接続しました。'; }
  catch (e) { statusEl.textContent = e.code === 'auth/operation-not-allowed' ? 'Firebase ConsoleでGoogleログインを有効にしてください。' : e.code === 'auth/unauthorized-domain' ? 'このドメインをFirebase Authenticationの承認済みドメインに追加してください。' : e.message; }
});
