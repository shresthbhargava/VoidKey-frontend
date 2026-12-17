import React from 'react';

export const Table: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <div className="relative w-full overflow-x-auto bg-white border border-[#E6E2D8] rounded-[12px] shadow-[0_1px_2px_rgba(14,26,43,0.04),0_8px_24px_-12px_rgba(14,26,43,0.12)]">
    <table className={`w-full border-collapse text-left text-[14px] ${className}`}>
      {children}
    </table>
  </div>
);

export const TableHeader: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <thead className="bg-[#FAF8F3] border-b border-[#ECE8DF]">{children}</thead>
);

export const TableBody: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <tbody className="divide-y divide-[#EFEBE3]">{children}</tbody>
);

export const TableRow: React.FC<
  React.HTMLAttributes<HTMLTableRowElement> & { clickable?: boolean }
> = ({ clickable = false, className = '', children, ...props }) => (
  <tr
    className={`${
      clickable ? 'hover:bg-[#FAFAF9] cursor-pointer' : 'hover:bg-[#FAFAF9]/70'
    } transition-colors ${className}`}
    {...props}
  >
    {children}
  </tr>
);

export const TableHead: React.FC<React.ThHTMLAttributes<HTMLTableCellElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <th
    className={`h-10 px-4 text-[12px] font-medium uppercase tracking-wider text-[#52525B] whitespace-nowrap ${className}`}
    {...props}
  >
    {children}
  </th>
);

export const TableCell: React.FC<React.TdHTMLAttributes<HTMLTableCellElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <td className={`px-4 py-3 text-[14px] text-[#18181B] align-middle ${className}`} {...props}>
    {children}
  </td>
);
