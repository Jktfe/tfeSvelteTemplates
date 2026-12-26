# Words in table cells

A column can have a `formatter`. It gets the value, and gives back the words people see:

```ts
import { formatCurrency } from '$lib/dataGridFormatters';

const columns = [
  { id: 'name', header: 'Name' },
  { id: 'salary', header: 'Salary', type: 'number', formatter: formatCurrency },
  { id: 'status', header: 'Status', formatter: (status) => (status === 'sick' ? 'Out sick' : 'Here') }
];
```

It works the same way in DataGridBasic and DataGridAdvanced. It only ever gives text, so data can't put HTML on the page.

## Ready-made ones

They're all in `src/lib/dataGridFormatters.ts`.

| Formatter | Turns | Into |
|---|---|---|
| `formatCurrency` | `75000` | £75,000 |
| `formatCurrencyDecimals` | `75000` | £75,000.00 |
| `formatCurrencyCompact` | `75000` | £75K |
| `formatPercentage` | `75` | 75% |
| `formatPercentageFromDecimal` | `0.75` | 75% |
| `formatDateUK` | `'2020-03-15'` | 15/03/2020 |
| `formatDateRelative` | `'2020-03-15'` | 6 years ago |
| `formatNumber` | `1234567` | 1,234,567 |
| `formatNumberCompact` | `1234567` | 1.2M |

## Colours, badges, buttons and links

- **In DataGridBasic,** use the `cell` snippet. There's an example in its guide.
- **In DataGridAdvanced,** give the column a `cellClass`, which returns the name of a CSS class. `createConditionalClass` makes one from a list of rules.

Don't rely on colour alone. Say it in words too, for people who can't tell the colours apart.
