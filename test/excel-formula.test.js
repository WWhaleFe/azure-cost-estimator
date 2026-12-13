import { describe, it, expect } from 'vitest';
import { colLetter, priceFormulaCells, totalFormulaCell } from '../src/ui/excel-formula.js';

describe('엑셀 열 문자',()=>{
  it.each([[0,'A'],[8,'I'],[11,'L'],[25,'Z'],[26,'AA'],[701,'ZZ'],[702,'AAA']])('%i번 열은 %s', (idx,letter)=>{
    expect(colLetter(idx)).toBe(letter);
  });
});

describe('엑셀 가격 수식과 계산된 값',()=>{
  it('일반 요금은 단가와 Qty, Hours를 참조한다',()=>{
    const item={unitPrice:0.236},monthly=item.unitPrice*3*730;
    expect(priceFormulaCells(item,{unit:item.unitPrice,monthly,year:monthly*12},6,8)).toEqual([
      0.236,{t:'n',v:monthly,f:'I6*G6*H6'},{t:'n',v:monthly*12,f:'J6*12'},
    ]);
  });

  it.each([3,10])('무료 허용량을 Qty×Hours에서 뺀다 (Qty=%i)',qty=>{
    const item={unitPrice:8684.1,_freeUnits:5},usage=1;
    const monthly=item.unitPrice*Math.max(0,qty*usage-item._freeUnits);
    expect(priceFormulaCells(item,{unit:item.unitPrice,monthly,year:monthly*12},7,8)).toEqual([
      8684.1,{t:'n',v:monthly,f:'I7*MAX(0,G7*H7-5)'},{t:'n',v:monthly*12,f:'J7*12'},
    ]);
  });

  it('월 정액은 Hours와 무료 허용량을 무시하고 우선 적용한다',()=>{
    const item={_billingMode:'monthly',_monthlyTotal:123.45,_freeUnits:5},qty=3;
    const unit=item._monthlyTotal/730,monthly=item._monthlyTotal*qty;
    expect(priceFormulaCells(item,{unit,monthly,year:monthly*12},6,8)).toEqual([
      {t:'n',v:item._monthlyTotal,z:'#,##0.00" /월"'},{t:'n',v:monthly,f:'I6*G6'},{t:'n',v:monthly*12,f:'J6*12'},
    ]);
  });

  it('월 정액 값이 숫자가 아니면 일반 요금을 적용한다',()=>{
    expect(priceFormulaCells({_billingMode:'monthly',_monthlyTotal:'730',unitPrice:2},{unit:2,monthly:12,year:144},6,8)).toEqual([
      2,{t:'n',v:12,f:'I6*G6*H6'},{t:'n',v:144,f:'J6*12'},
    ]);
  });

  it('무료 허용량이 0이어도 MAX 수식을 사용한다',()=>{
    expect(priceFormulaCells({_freeUnits:0},{unit:2,monthly:12,year:144},6,8)[1]).toEqual({t:'n',v:12,f:'I6*MAX(0,G6*H6-0)'});
  });

  it('계산 결과가 없으면 빈 칸을 반환한다',()=>{
    expect(priceFormulaCells(null,null,6,8)).toEqual(['','','']);
  });

  it('두 번째 가격 그룹과 다른 데이터 행의 주소를 사용한다',()=>{
    expect(priceFormulaCells({unitPrice:2},{unit:2,monthly:12,year:144},9,11)).toEqual([
      2,{t:'n',v:12,f:'L9*G9*H9'},{t:'n',v:144,f:'M9*12'},
    ]);
  });
});

describe('엑셀 합계 수식',()=>{
  it('월 비용의 전체 데이터 행을 더하고 기존 합계 값을 보존한다',()=>{
    expect(totalFormulaCell(9,6,8,123.456)).toEqual({t:'n',v:123.456,f:'SUM(J6:J8)'});
  });
  it('두 번째 그룹의 연 비용 열을 더한다',()=>{
    expect(totalFormulaCell(13,6,6,144)).toEqual({t:'n',v:144,f:'SUM(N6:N6)'});
  });
  it('데이터가 없으면 수식 없이 숫자 0을 반환한다',()=>{
    expect(totalFormulaCell(9,6,5,0)).toBe(0);
  });
});
