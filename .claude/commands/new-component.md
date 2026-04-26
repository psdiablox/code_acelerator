Create a new React component from a design description or screenshot.

## Arguments
$ARGUMENTS — describe the component (e.g. "UserCard showing avatar, name, role, and a follow button")

## Steps

### 1. Check design tokens and existing components
```bash
cat shared/design-tokens.json
ls frontend/src/components/
```
Reuse tokens and existing components. Never duplicate what already exists.

### 2. Component rules
- **One file per component**: `ComponentName.tsx` + `ComponentName.test.tsx`
- **TypeScript**: explicit prop interface, no `any`
- **No inline styles**: use CSS modules (`Component.module.css`) or token-based classes
- **No hardcoded colors/sizes**: use CSS variables from `tokens.css`
- **Accessibility**: semantic HTML, `aria-label` on icon-only buttons, `alt` on images
- **No business logic**: components are dumb. Data fetching belongs in hooks (`useX.ts`)

### 3. Component template
```tsx
// frontend/src/components/UserCard/UserCard.tsx
import styles from './UserCard.module.css';

interface UserCardProps {
  name: string;
  role: string;
  avatarUrl?: string;
  onFollow?: () => void;
}

export function UserCard({ name, role, avatarUrl, onFollow }: UserCardProps) {
  return (
    <article className={styles.card}>
      <img
        src={avatarUrl ?? '/default-avatar.png'}
        alt={`${name} avatar`}
        className={styles.avatar}
      />
      <div className={styles.info}>
        <p className={styles.name}>{name}</p>
        <p className={styles.role}>{role}</p>
      </div>
      {onFollow && (
        <button className={styles.followBtn} onClick={onFollow}>
          Follow
        </button>
      )}
    </article>
  );
}
```

### 4. CSS module — use design tokens
```css
/* UserCard.module.css */
.card {
  display: flex;
  align-items: center;
  gap: var(--spacing-3);
  padding: var(--spacing-4);
  background: var(--color-surface);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
}

.name {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.role {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.followBtn {
  margin-left: auto;
  padding: var(--spacing-2) var(--spacing-4);
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.followBtn:hover { filter: brightness(0.92); }
```

### 5. Write a test
```tsx
// UserCard.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserCard } from './UserCard';

test('renders name and role', () => {
  render(<UserCard name="Alice" role="Admin" />);
  expect(screen.getByText('Alice')).toBeInTheDocument();
  expect(screen.getByText('Admin')).toBeInTheDocument();
});

test('calls onFollow when button is clicked', async () => {
  const onFollow = vi.fn();
  render(<UserCard name="Alice" role="Admin" onFollow={onFollow} />);
  await userEvent.click(screen.getByRole('button', { name: /follow/i }));
  expect(onFollow).toHaveBeenCalledOnce();
});

test('does not render follow button when onFollow is not provided', () => {
  render(<UserCard name="Alice" role="Admin" />);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
```

### 6. Export from index
Add to `frontend/src/components/index.ts`:
```ts
export { UserCard } from './UserCard/UserCard';
```
