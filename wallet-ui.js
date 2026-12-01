import { observeSharedAccount, signInToSharedAccount, observeSharedBalance, observeSharedTransactions, mountEmailAuthControls } from './shared-wallet.js';
const balanceEl = document.getElementById('shared-wallet-balance');
const statusEl = document.getElementById('shared-wallet-status');
const loginButton = document.getElementById('shared-wallet-login');
const report = document.getElementById('wallet-game-report');
const games = { blackjack: 'ブラックジャック', daifugo: '大富豪', poker: 'ポーカー', roulette: 'ルーレット' };
const selectedGame = new URLSearchParams(location.search).get('game');
const yen = (value) => `${Math.round(value).toLocaleString('ja-JP')}円`;
let stopBalance, stopTransactions;

function renderTransactions(transactions) {
  const totals = Object.fromEntries(Object.keys(games).map((game) => [game, { opening: 0, net: 0 }]));
  for (const item of transactions) {
    if (!totals[item.game]) continue;
    const amount = Number(item.amount) || 0;
    if (item.details?.action === 'legacy_migration') totals[item.game].opening += amount;
    else totals[item.game].net += amount;
  }
  document.getElementById('wallet-report-title').textContent = selectedGame && games[selectedGame] ? `${games[selectedGame]}の残高・収支` : 'ゲーム別残高・収支';
  document.getElementById('wallet-game-summary').innerHTML = Object.entries(games).map(([game, name]) => {
    const gameTotal = totals[game], balance = gameTotal.opening + gameTotal.net;
    return `<div class="wallet-game-row ${game === selectedGame ? 'is-selected' : ''}"><strong>${name}</strong><span>残高 ${yen(balance)}</span><span class="${gameTotal.net >= 0 ? 'wallet-positive' : 'wallet-negative'}">収支 ${gameTotal.net > 0 ? '+' : ''}${yen(gameTotal.net)}</span></div>`;
  }).join('');
  const recent = transactions.filter((item) => games[item.game]).slice(0, 12);
  document.getElementById('wallet-history').innerHTML = recent.length ? recent.map((item) => {
    const amount = Number(item.amount) || 0;
    const reason = item.details?.action === 'legacy_migration' ? '旧残高の移行' : 'ゲーム精算';
    return `<li class="wallet-history-row"><span>${games[item.game]} · ${reason}<br><small>${new Date(item.createdAt || 0).toLocaleString('ja-JP')}</small></span><strong class="${amount >= 0 ? 'wallet-positive' : 'wallet-negative'}">${amount > 0 ? '+' : ''}${yen(amount)}</strong></li>`;
  }).join('') : '<li class="wallet-history-row">取引履歴はまだありません。</li>';
}

mountEmailAuthControls(loginButton, statusEl);
observeSharedAccount((account) => {
  if (stopBalance) stopBalance();
  if (stopTransactions) stopTransactions();
  report.hidden = !account;
  if (!account) { loginButton.textContent = 'Googleでログイン'; balanceEl.textContent = 'ログインすると残高を確認できます。'; return; }
  loginButton.textContent = `Google接続済み：${account.displayName}`;
  stopBalance = observeSharedBalance(account.uid, (balance) => {
    balanceEl.textContent = balance === null ? '残高を読み込めません' : yen(balance);
  }, (error) => { statusEl.textContent = error.message; });
  stopTransactions = observeSharedTransactions(account.uid, renderTransactions, (error) => { statusEl.textContent = error.message; });
});
loginButton.addEventListener('click', async () => {
  try { await signInToSharedAccount(); statusEl.textContent = 'Googleアカウントに接続しました。'; }
  catch (e) { statusEl.textContent = e.code === 'auth/operation-not-allowed' ? 'Firebase ConsoleでGoogleログインを有効にしてください。' : e.code === 'auth/unauthorized-domain' ? 'このドメインをFirebase Authenticationの承認済みドメインに追加してください。' : e.message; }
});

