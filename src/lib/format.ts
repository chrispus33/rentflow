export const num = (n: number) => n.toLocaleString('en-KE', { maximumFractionDigits: 2 })
export const money = (n: number) => 'KES ' + num(n)
export const initials = (s: string) =>
  s
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

export function csv(rows: (string | number)[][]) {
  const a = document.createElement('a')
  a.href =
    'data:text/csv;charset=utf-8,' +
    encodeURIComponent(
      rows
        .map((r) =>
          r
            .map(
              (c) =>
                '"' +
                String(c)
                  .replace(/^[=+@-]/, "'$&")
                  .replaceAll('"', '""') +
                '"',
            )
            .join(','),
        )
        .join('\r\n'),
    )
  a.download = 'RentFlow.csv'
  a.click()
}
