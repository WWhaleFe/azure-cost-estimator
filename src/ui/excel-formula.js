export function colLetter(idx0){
  let s='';for(let n=idx0+1;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;
  return s;
}

export function priceFormulaCells(item,d,excelRow,unitColIdx){
  if(!d)return['','',''];
  const u=colLetter(unitColIdx)+excelRow,m=colLetter(unitColIdx+1)+excelRow;
  const monthly=item._billingMode==='monthly'&&typeof item._monthlyTotal==='number';
  const f=monthly?`${u}*G${excelRow}`
    :typeof item._freeUnits==='number'?`${u}*MAX(0,G${excelRow}*H${excelRow}-${item._freeUnits})`
    :`${u}*G${excelRow}*H${excelRow}`;
  return[monthly?{t:'n',v:item._monthlyTotal,z:'#,##0.00" /월"'}:d.unit,{t:'n',v:d.monthly,f},{t:'n',v:d.year,f:`${m}*12`}];
}

export function totalFormulaCell(colIdx,firstRow,lastRow,value){
  if(lastRow<firstRow)return 0;
  const c=colLetter(colIdx);return{t:'n',v:value,f:`SUM(${c}${firstRow}:${c}${lastRow})`};
}
