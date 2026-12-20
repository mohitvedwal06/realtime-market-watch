import { memo } from 'react';
import {
  ChangeCell,
  CompanyCell,
  LtpCell,
  PriceCell,
  SymbolCell,
  VolumeCell,
} from './cells';
import { cell } from './columns';

type Props = { symbol: string; name: string };

export const TableRow = memo(function TableRow({ symbol, name }: Props) {
  return (
    <tr className="h-[46px]">
      <SymbolCell symbol={symbol} />
      <CompanyCell name={name} />
      <LtpCell symbol={symbol} />
      <ChangeCell symbol={symbol} />
      <td className={cell} />
      <PriceCell symbol={symbol} field="dayHigh" />
      <PriceCell symbol={symbol} field="dayLow" />
      <VolumeCell symbol={symbol} />
      <PriceCell symbol={symbol} field="high52w" />
      <PriceCell symbol={symbol} field="low52w" />
      <PriceCell symbol={symbol} field="open" />
      <PriceCell symbol={symbol} field="prevClose" />
      <PriceCell symbol={symbol} field="bid" />
      <PriceCell symbol={symbol} field="ask" />
    </tr>
  );
});
