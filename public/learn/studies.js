export const baskets=[
  ['Foreign Exchange and Commodities','FX rolls and forward valuation · commodity curves, delivery and basis',[
    ['A dealer rolls a spot position tom/next. Which two dates and legs belong on the ticket?','Draw tomorrow and spot settlement. Reverse the existing currency exposure on the near date and reinstate it on the far date. Price the roll on the dealer side required.'],
    ['How would you revalue an outstanding FX outright?','Match its remaining value date to a current forward, compare contracted and replacement cash flows in one currency, then discount the difference.'],
    ['Which rates enter a forward-forward FX swap?','Build outrights for both future dates from consistent spot and points. Choose each side for its own cash flow. Track any residual spot exposure when the principal amounts differ.'],
    ['What separates a physical jet-fuel price from a gasoil hedge?','Identify grade, loading or delivery port, freight terms and pricing window. After matching currency and units, the residual jet/gasoil differential is basis exposure.'],
    ['How do you recover an unknown month from a quoted strip average?','Multiply the average by total pricing weight, subtract the known weighted months and divide by the missing weight. Check which business days and settlements the contract specifies.']]],
  ['Interest Rates','Bond cash flows, zero and par curves · duration, repo and collateral',[
    ['What does a buyer actually pay for a coupon bond between coupon dates?','Start with the clean quote per 100, calculate accrued interest using the bond convention, then scale the dirty price by nominal. Check ex-coupon treatment.'],
    ['How do you obtain a par coupon from discount factors?','Discount each unit coupon using its accrual fraction. Divide one minus the final discount factor by the resulting annuity. Match coupon frequency and dates.'],
    ['Why can a particular bond repo below general collateral?','Borrowers need that specific security. Compare its special repo rate with the general collateral rate for the same period to estimate the value of access.'],
    ['How do you check a repo margin call?','Mark collateral at the current dirty price, accrue the cash exposure, then reapply the agreed margin ratio or haircut. The transfer restores the contractual coverage.'],
    ['How would a one-basis-point move affect a fixed-rate bond?','Use dirty market value and modified duration for a first-order PV01. Specify the sign for a yield increase and the currency per basis point.']]],
  ['Linear Derivatives','Futures strips, FRAs and swaps · delivery, commodity hedges and credit derivatives',[
    ['Why might an IMM futures strip leave a borrower with residual risk?','Match each contract’s accrual dates and rate sensitivity to the borrowing period. Check stub dates, reference-rate basis, daily margining and convexity.'],
    ['What changes when an IRS is valued on multiple curves?','Project floating coupons on the reference-rate curve. Discount dated net cash flows on the curve consistent with collateral terms.'],
    ['What is exchanged in a cross-currency basis swap?','Map both principal exchanges, both floating legs and the spread-bearing leg. Preserve the agreed FX conversion at maturity and value both streams in one currency.'],
    ['How does a bond futures seller choose what to deliver?','Compare the invoice proceeds and the financed cost of each eligible bond, including coupons. Highest implied repo identifies the cheapest-to-deliver under the assumptions.'],
    ['Who bears the credit exposure in a single-name CDS?','The protection seller takes the defined credit-event exposure for premium income. Check reference entity, seniority, maturity and settlement terms against the exposure being hedged.']]],
  ['Option-Based Derivatives','Volatility, skew and Greeks · structures, parity and embedded options',[
    ['Which risk changes when spot moves after a delta hedge?','Gamma changes delta as spot changes. Recalculate net delta at the new spot. Separately identify vega exposure to volatility and theta exposure to elapsed time.'],
    ['What does a risk-reversal quote tell you?','Compare implied volatilities of the call and put at matched absolute delta and expiry. Check the market’s call-minus-put convention, base currency and delta convention.'],
    ['How do you identify a synthetic long forward?','For European options on the same underlying, strike and expiry, combine a long call with a short put. Inspect the net expiry payoff across spot levels.'],
    ['What is the difference between a cap and a payer swaption?','A cap pays for individual reset periods above a strike. A payer swaption gives the right to enter a pay-fixed swap under its exercise terms.'],
    ['Why could an option hedge change sharply near a barrier?','Whether the barrier has been reached affects the payoff. Check monitoring times and how close spot is before interpreting quoted delta.']]],
  ['Principles of Risk','Tail losses, capital and liquidity · netting, clearing and valuation adjustments',[
    ['What does expected shortfall add to a VaR threshold?','VaR identifies a loss quantile at a stated horizon and confidence level. Expected shortfall measures the mean loss in the associated tail.'],
    ['How do backtesting and stress testing answer different questions?','Compare realised losses with prior model forecasts to backtest. Apply a specified severe market shock to current positions to stress test.'],
    ['Why can a solvent desk still face a liquidity shortfall?','Put cash and collateral movements into dated buckets. Margin calls can arrive before funding or sale proceeds settle. Test a stressed outflow and identify usable collateral.'],
    ['What changes when a CCP novates a trade?','The CCP becomes counterparty to each side. Track initial margin, variation margin and the default waterfall. Observe the concentration and liquidity risks.'],
    ['Which risk adjustment corresponds to a counterparty weakening?','CVA reflects the counterparty credit component of derivative value. Keep funding and collateral effects identifiable when explaining a valuation move.']]]
];
export const latWork=[
 ['Fundamental analysis','A gasoline crack widens while Brent falls.','Record both dated legs, their sources, units and months. Explain whether product strength or crude weakness drove the move. Identify one release that could challenge your explanation.','/learn/pricing.html','Open spread worksheet'],
 ['Technical analysis','A 4H candle closes back inside the outer Bollinger Band.','Mark support or resistance first. Save the rejection, RSI turn and confirmation level. State the price action that would invalidate the setup before revealing the next candle.','/trading-plan#chart-study','Open chart replay'],
 ['Risk management','You trade a broker CFD after researching an exchange future.','Record both instruments, contract size or value per point, quote currency and expiry. Estimate loss at the planned stop in account currency. Identify the basis and slippage that remain.','/trading-plan#trade-sheet-builder','Open trade ticket'],
 ['Trading psychology','A losing trade followed every entry rule.','Review the pre-entry chart first. Record one decision you could control, then reveal the exit. Compare your process grade with the realised outcome and set one observable rule for the next session.','/trading-plan#saved-trades','Open journal']
];
