# Card JSON

One card is one JSON object. The JSON Schema is in [../schema.json](../schema.json).

| Field | Required | Type | Limit | What it holds |
| --- | --- | --- | --- | --- |
| `name` | yes | text | 48 characters | The person's name, or the business name for a shared team file. |
| `title` | no | text | 70 characters | Job title or role. |
| `company` | no | text | 60 characters | Company or studio name. |
| `phone` | no | text | 32 characters | Printed as written. Use the international form, such as `+44 7700 900418`. |
| `email` | no | text | 64 characters | Must look like `name@domain.tld`. |
| `website` | no | text | 64 characters | Printed without `https://` and `www.`. |
| `address` | no | text | 120 characters | A newline (`\n`) starts a new line. |
| `socials` | no | list of text | 4 entries, 48 characters each | Handles or short links, such as `@crumbandkiln` or `github.com/kenji`. |
| `logo` | no | text | 400,000 characters | An `https://` URL or a `data:image/png`, `jpeg`, `gif`, `webp` or `svg+xml` URI. Anything else is refused. |
| `message` | no | text | 160 characters | A short line for the back. |
| `qr` | no | `true` or `false` | | Default `false`. A vCard QR code on the back. |
| `theme` | no | `letterpress`, `swiss`, `luxe`, `studio` or `mono` | | Default `swiss`. See [themes.md](themes.md). |
| `size` | no | `eu`, `us` or `square` | | Default `eu`: 85 × 55 mm. `us`: 3.5 × 2 in. `square`: 55 × 55 mm. |
| `lang` | no | language tag | | Default `en`. `ar`, `he`, `fa` and `ur` set the card right to left. |
| `$schema` | no | URL | | Lets editors check the file. |

Any other field is an error. All text is escaped: HTML shows as text; it never runs.

## The QR code

The QR code holds a vCard 3.0 with the name, phone and email, then the company, website, title and address while they fit in 213 bytes. Fields drop from the end of that list. `validate` warns about each field it left out, and fails when the name, phone and email alone do not fit.

## Team CSV

Pass a CSV with `--csv team.csv`. Each row is one card, merged over the card JSON.

- The header row needs a `name` column. Other columns: `title`, `phone`, `email`, `website`, `address`, `socials`, `message`. Headers are case-insensitive.
- An empty cell keeps the value from the JSON. An empty `name` is an error.
- `socials` splits on `|`: `@ann|github.com/ann`.
- Quote a value that holds a comma. `\n` in a cell starts a new line.

```csv
name,title,phone,email
Tomasz Wielgosz,Founder and frame builder,+44 7700 900101,tomasz@haldenbikes.example
Amara Nwosu,Bike fitter,+44 7700 900102,amara@haldenbikes.example
```

## Example

```json
{
  "name": "Inês Valadares",
  "title": "Principal architect",
  "company": "Valadares Sá Arquitetos",
  "phone": "+44 7700 900418",
  "email": "ines@valadares-sa.example",
  "website": "valadares-sa.example",
  "address": "14 Lantern Yard, London E8",
  "message": "Houses, schools and small public buildings, designed to age well.",
  "qr": true,
  "theme": "swiss",
  "size": "eu"
}
```
