/** Server-side deterministic finance calculation, kept in parity with the browser fpCompute. */
import './capacity_engine.js';
export function computeFinanceScenario(base,scenario,params){
 const start=base.startup.reduce((s,[,v])=>s+v,0);
 const firstSaleWeek=Number.isInteger(base.firstSaleWeek)&&base.firstSaleWeek>0?base.firstSaleWeek:null;
 const fixed=base.fixed.reduce((s,[,v])=>s+v,0);
 const margin=base.price-base.unitCost;
 // Zapas początkowy opłacono w startup. Towar sprzedany obciąża wynik
 // operacyjny (koszt własny sprzedaży), ale gotówka odpływa dopiero przy
 // zakupach uzupełniających zapas, nie ponownie przy sprzedaży tych samych sztuk.
 const inventory=base.inventory&&Number.isFinite(Number(base.inventory.initialStockCost))?base.inventory:null;
 let stockValue=inventory?Math.max(0,Number(inventory.initialStockCost)):0;
 let cumulative=-start;const monthly=[];
 for(let m=1;m<=12;m++){
  const preSalesMonths=Math.max(0,Math.min(6,Math.floor(Number(base.monthsBeforeFirstSale)||0)));
  const salesMonth=m-preSalesMonths;
  const activeWeeks=firstSaleWeek&&Math.ceil(firstSaleWeek/4)===m?4-((firstSaleWeek-1)%4):4;
  const firstSalePartial=salesMonth===1&&firstSaleWeek?activeWeeks/4:1;
  const lines=Array.isArray(base.streams)&&base.streams.length>1
   ?base.streams.map(s=>{
      const season=Array.isArray(s.seasonality)?s.seasonality[m-1]:(Array.isArray(base.seasonality)?base.seasonality[m-1]:1);
      const units=salesMonth<=0?0:Math.max(0,Math.round(s.initialUnits*params.quantity*Math.pow(1+s.growth*params.growth,salesMonth-1)*season*firstSalePartial));
      const direct=units*s.unitCost, warranty=units*(Number(s.warrantyReservePerUnit)||0);
      return {name:s.name,unit:s.unit,units,revenue:units*s.price,variable:direct+warranty,direct,warranty,season};
     })
   :[(()=>{
      const season=Array.isArray(base.seasonality)?base.seasonality[m-1]:1;
      const units=salesMonth<=0?0:Math.max(0,Math.round(base.initialUnits*params.quantity*Math.pow(1+base.growth*params.growth,salesMonth-1)*season*firstSalePartial));
      const warranty=units*(Number(base.warrantyReservePerUnit)||0);
      const direct=units*(base.unitCost-(Number(base.warrantyReservePerUnit)||0));
      return {name:base.unit,unit:base.unit,units,revenue:units*base.price,variable:direct+warranty,direct,warranty,season};
     })()];
  const confirmedLimit=base.confirmedCapacity||null;
  const capacityResult=globalThis.DLCapacity?.capFinanceLines(lines,confirmedLimit,lines.map((row,i)=>Array.isArray(base.streams)&&base.streams.length>1?Number(base.streams[i]?.serviceMinutes)||null:Number(base.serviceMinutes)||null),{activeWeeks:salesMonth<=0?0:activeWeeks})||{lines,limited:false,confirmed:false};
  const delivered=capacityResult.lines;
  const units=delivered.reduce((n,x)=>n+x.units,0);
  const revenue=delivered.reduce((n,x)=>n+x.revenue,0),variable=delivered.reduce((n,x)=>n+x.variable,0);
  const operating=revenue-variable-fixed;
  let inventoryConsumed=0,inventoryPurchased=0;
  if(inventory){
    inventoryConsumed=delivered.filter(x=>!Array.isArray(inventory.streamNames)||inventory.streamNames.includes(x.name)).reduce((n,x)=>n+x.direct,0)*inventory.variableCostShare;
    inventoryPurchased=Math.max(0,inventoryConsumed-stockValue);
    stockValue=Math.max(0,stockValue-inventoryConsumed);
  }
  const cashVariable=inventory ? variable-inventoryConsumed+inventoryPurchased : variable;
  const cashFlow=revenue-cashVariable-fixed;
  cumulative+=cashFlow;
  monthly.push({month:m,units,revenue,variable,fixed,operating,cumulative,streams:delivered,capacity:capacityResult.confirmed?{activeWeeks:capacityResult.activeWeeks,limited:capacityResult.limited,requestedUnits:capacityResult.requestedUnits,deliveredUnits:capacityResult.deliveredUnits,timeValidated:capacityResult.timeValidated,unknownServiceTimes:capacityResult.unknownServiceTimes,usedMinutes:capacityResult.usedMinutes,availableMinutes:capacityResult.availableMinutes,availableMinutesPerWeek:capacityResult.availableMinutesPerWeek,weeklySchedule:capacityResult.weeklySchedule,streamMix:capacityResult.streamMix}:null,cashFlow,cashVariable,inventoryConsumed,inventoryPurchased,stockRemaining:stockValue});
 }
 const revenue=monthly.reduce((s,m)=>s+m.revenue,0),variable=monthly.reduce((s,m)=>s+m.variable,0),operating=monthly.reduce((s,m)=>s+m.operating,0);
 const deficit=Math.max(0,...monthly.map(m=>-m.cumulative),start);
 const monthEndMinimumCapital=deficit;
 const preSaleCapital=Math.round((Math.max(start,...monthly.filter(row=>row.month<=Math.max(0,Number(base.monthsBeforeFirstSale)||0)).map(row=>-row.cumulative))+(firstSaleWeek?fixed*((firstSaleWeek-1)%4)/4:0))*100)/100;
 const minimumCapital=Math.round(Math.max(monthEndMinimumCapital,preSaleCapital)*100)/100;
 const reserve=Math.max(2*fixed,Math.max(0,Number(base.cashReserve)||0),Math.max(0,Number(base.cashReserveFloor)||0));const recommendedCapital=minimumCapital+reserve;
 const breakEven=margin>0?Math.ceil(fixed/margin):null;
 const firstProfit=monthly.find(m=>m.operating>=0)?.month||null;
 const firstCashPositive=monthly.find(m=>m.cumulative>=0)?.month||null;
 return {scenario,monthly,monthsBeforeFirstSale:Math.max(0,Math.min(6,Math.floor(Number(base.monthsBeforeFirstSale)||0))),capacityCappedMonths:monthly.filter(m=>m.capacity?.limited).length,start,fixed,margin,breakEven,firstProfit,firstCashPositive,revenue,variable,operating,cashFlow:monthly.reduce((sum,row)=>sum+row.cashFlow,0),minimumCapital,monthEndMinimumCapital,preSaleCapital,reserve,recommendedCapital,cumulative,netAfterStartup:operating-start,
  inventoryCashMethod:inventory?'Początkowy zapas opłacono w wydatkach startowych; zakupy uzupełniające pojawiają się w gotówce, a zużycie w wyniku operacyjnym. Nie uwzględnia terminów płatności.':'Model przybliżony: koszt zmienny zapłacony w miesiącu sprzedaży.'};
}
