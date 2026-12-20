import { memo } from 'react';
import { ChangeCell, LtpCell, PriceCell, TextCell, VolumeCell } from './cells';

type Props = { symbol: string; name: string };

export const TableRow = memo(function TableRow({ symbol, name }: Props) {
  return (
    <tr>
      <TextCell className="symbol" text={symbol} />
      <TextCell className="company" text={name} />
      <LtpCell symbol={symbol} />
      <ChangeCell symbol={symbol} />
      <td />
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
