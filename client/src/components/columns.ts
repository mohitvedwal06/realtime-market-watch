// class names shared by the header and the body rows
export const cell = 'border-r border-b border-line py-1 pr-1';
export const plainColumn = 'pl-2 sm:pl-3';

export const symbolColumn = 'sticky left-0 pl-2.5 sm:pl-5';
export const companyColumn = 'sticky left-(--symbol-width) pl-2 sm:pl-3';
export const ltpColumn =
  'sticky left-[calc(var(--symbol-width)+var(--company-width))] pl-2 group-data-scrolled:shadow-sticky sm:pl-3';
