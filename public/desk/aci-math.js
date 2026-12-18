export function cashFlows(mode, v, pair) {
  const [base, terms] = pair.split('/');
  const money = (amount, currency) => new Intl.NumberFormat('en-GB',{style:'currency', currency, currencyDisplay:'code'}).format(amount);
  const positive = n => Number.isFinite(n) && n > 0;
  if (!positive(v.amount)) throw Error('Enter a positive amount.');
  if (mode === 'spot') {
    if (!positive(v.spot)) throw Error('Enter the agreed spot rate or capture a quote.');
    const buy = v.side === 'Buy';
    return (buy ? 'Receive ' : 'Pay ') + money(v.amount, base) + (buy ? ' and pay ' : ' and receive ') + money(v.amount * v.spot, terms) + ' on the agreed value date.';
  }
  if (!Number.isInteger(v.days) || !positive(v.days)) throw Error('Enter a whole number of days greater than zero.');
  if (!Number.isFinite(v.rate)) throw Error('Enter the applicable rate as a percentage.');
  const accrual = v.days / 360;
  if (mode === 'repo') {
    const interest = v.amount * v.rate / 100 * accrual;
    if (!positive(v.amount + interest)) throw Error('These inputs imply non-positive repurchase cash.');
    return 'Cash borrower receives ' + money(v.amount,'USD') + ' at inception and pays ' + money(v.amount + interest,'USD') + ' at maturity. Repo interest ' + money(interest,'USD') + '.';
  }
  if (!Number.isFinite(v.second)) throw Error('Enter both rates as percentages.');
  if (mode === 'swap') {
    const fixed = v.amount * accrual * v.rate / 100, floating = v.amount * accrual * v.second / 100;
    const net = floating - fixed;
    return 'Fixed coupon ' + money(fixed,'USD') + ' · floating coupon ' + money(floating,'USD') + '. Fixed payer ' + (Math.abs(net) < 0.005 ? 'has zero net settlement.' : (net > 0 ? 'receives ' : 'pays ') + money(Math.abs(net),'USD') + ' net.');
  }
  if (!positive(v.spot)) throw Error('Enter the mid spot rate or capture a quote.');
  const factor = (rate, currency) => 1 + rate / 100 * v.days / (currency === 'GBP' ? 365 : 360);
  const baseFactor = factor(v.rate, base), termsFactor = factor(v.second, terms);
  if (!positive(baseFactor) || !positive(termsFactor)) throw Error('The rates imply a non-positive accrual factor.');
  const forward = v.spot * termsFactor / baseFactor;
  return 'Theoretical mid ' + forward.toFixed(5) + ' ' + pair + ' · ' + ((forward-v.spot)*10000).toFixed(2) + ' forward points. A buyer receives ' + money(v.amount,base) + ' and pays ' + money(v.amount*forward,terms) + ' on maturity.';
}
