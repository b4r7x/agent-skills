# Examples

Before/after pairs. "Before" is the diff an agent tends to produce; "after" is the diff this skill asks for.

## Contents

1. Symptom patch vs chokepoint fix (§3)
2. Copy vs reuse and move (§2, §4)
3. Native input vs the project's DatePicker (§2, §6)
4. Bolted-on flag vs redesign (§4)
5. Error-masking catch vs recovery (§6, §7)

## 1. Symptom patch vs chokepoint fix

Ticket: "The refund receipt shows wrong totals." Checkout, refunds, the CSV export and invoices all call one parser:

```ts
// lib/money.ts
export function parseAmount(raw: string): number {
  return parseFloat(raw); // parseFloat("1,299.00") === 1
}
```

Before: the patch lands where the ticket points.

```tsx
// features/refunds/receipt.tsx
<Total value={parseAmount(refund.amount.replace(',', ''))} />
```

The receipt is still wrong for "1,299,000.00", because `replace` removes only the first comma. Checkout, the export and invoices still read "1,299.00" as 1.

After: the fix lands where the bad value is produced.

```ts
// lib/money.ts
export function parseAmount(raw: string): number {
  return parseFloat(raw.replaceAll(',', ''));
}
```

```ts
// features/export/csv.test.ts: a caller the ticket did not name
test('exports amounts that carry thousands separators', () => {
  expect(toCsvRow({ id: 'o-1', amount: '1,299.00' })).toBe('o-1,1299.00');
});
```

Why: `grep -rn "parseAmount("` lists four callers, and none of them depends on the truncated value. One fix in the function they share repairs all four. The test goes in first and fails on the old code, then passes after the fix, through a caller the ticket never mentioned (§8). Had one caller needed the old value, that would be a decision to raise with the user, not a guard to add (§3).

## 2. Copy vs reuse and move

Ticket: "Add 'Duplicate project'. The copy needs a unique slug." The import feature already has the rule: `features/import/slug.ts` exports `toUrlKey(name)` ("Café Ürban" → "cafe-urban") and `ensureUnique(key)`, which appends `-2`, `-3` and so on until no project uses the key.

Before: a second slug function inside the new feature.

```ts
// features/projects/duplicate.ts
function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

let slug = slugify(`${source.name} copy`);
for (let n = 2; await db.project.findUnique({ where: { slug } }); n++) {
  slug = `${slugify(`${source.name} copy`)}-${n}`;
}
```

"Café Ürban" becomes "caf-rban-copy", and the loop is a second copy of `ensureUnique`.

After, in two steps:

1. A move with no behaviour change, tests green: `features/import/slug.ts` becomes `lib/slug.ts`, and its importers are updated.
2. The change itself:

```ts
// features/projects/duplicate.ts
import { ensureUnique, toUrlKey } from '../../lib/slug.js';

const slug = await ensureUnique(toUrlKey(`${source.name} copy`));
```

Why: the rule "what a project URL key is" already had a home (§2 rung 2). The change calls that code, so moving it where both features reach it is the enabling refactor (§4). It goes in first, with tests passing, so the behavioural diff stays at two lines.

## 3. Native input vs the project's DatePicker

Ticket: "Add a due date to the task form." The app uses shadcn/ui with react-hook-form and zod, and `components/ui/date-picker.tsx` already exists.

Before: the native input and a check in the submit handler.

```tsx
<input type="date" {...form.register('dueDate')} />
```

```ts
// onSubmit
if (values.dueDate && Number.isNaN(Date.parse(values.dueDate))) {
  form.setError('dueDate', { message: 'Invalid date' });
  return;
}
```

After: the component and the form pattern that every other field uses. The date rule lives in the schema.

```tsx
<FormField
  control={form.control}
  name="dueDate"
  render={({ field }) => (
    <FormItem>
      <FormLabel>Due date</FormLabel>
      <DatePicker value={field.value} onChange={field.onChange} />
      <FormMessage />
    </FormItem>
  )}
/>
```

```ts
// task-schema.ts
dueDate: z.date().optional(),
```

Why: rung 3 (the project's stack) comes before rung 4 (native features). The native input would be the one field that looks, localises and handles the keyboard unlike the rest of the form. The date check exists once, in the schema the form already validates with (§6). `package.json` does not change.

## 4. Bolted-on flag vs redesign

Ticket: "Tasks can have multiple assignees."

Before: a second field next to the first.

```prisma
model Task {
  id               String   @id @default(cuid())
  assigneeId       String?
  extraAssigneeIds String[]
}
```

```ts
where: { OR: [{ assigneeId: userId }, { extraAssigneeIds: { has: userId } }] }
```

Every reader of `Task` now handles two shapes of "who is assigned", and nothing stops one user from appearing in both.

After: the model says what the requirement says.

```prisma
model Task {
  id        String @id @default(cuid())
  assignees User[] @relation("TaskAssignees")
}

model User {
  id    String @id @default(cuid())
  tasks Task[] @relation("TaskAssignees")
}
```

```ts
where: { assignees: { some: { id: userId } } }
```

One migration copies each `assigneeId` into the join table and drops the column. Every reader moves to `assignees` in the same change, and `grep -rnw assigneeId src` finds nothing.

Why: a requirement that changes the model changes the types, the schema and the names (§4, redesign as if day one). The old path goes in the same change (§4, migrate and delete). The model change is the ask, so it cannot outgrow it; never ship the bolted-on field.

## 5. Error-masking catch vs recovery

Ticket: "Import users from CSV." `rows` comes from the project's CSV parser.

Before:

```ts
const users: User[] = [];
for (const row of rows) {
  try {
    users.push(toUser(row));
  } catch {
    // skip bad rows
  }
}
return users;
```

The admin sees "Imported 812 users" and never learns that 188 rows were dropped.

After: record the failure and continue the batch. The upload handler shows both lists.

```ts
const users: User[] = [];
const errors: string[] = [];
rows.forEach((row, i) => {
  const parsed = UserRow.safeParse(row);
  if (parsed.success) users.push(parsed.data);
  else errors.push(`line ${i + 2}: ${parsed.error.issues[0].message}`); // line 1 is the header
});
return { users, errors };
```

Why: "record the failure and continue a batch" is a recovery; an empty catch is not (§7). `UserRow` is the one parse at the boundary, and the code after it trusts `User` (§6).
