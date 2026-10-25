import type { CSSProperties, ReactNode } from 'react';
import styles from './Skeleton.module.css';

function cx(...names: (string | false | undefined)[]) {
  return names.filter(Boolean).join(' ');
}

/* Base block. Decorative, so it is hidden from screen readers. */
type SkeletonBlockProps = {
  width?: string;
  height?: string;
  rounded?: 'sm' | 'full';
  className?: string;
};

export function SkeletonBlock({
  width = '100%',
  height = '1rem',
  rounded = 'sm',
  className,
}: SkeletonBlockProps) {
  return (
    <span
      aria-hidden="true"
      className={cx(styles.block, rounded === 'full' && styles.roundedFull, className)}
      style={{ width, height }}
    />
  );
}

/* Wrapper that announces the loading state once, then hides the placeholders. */
type RegionProps = {
  label?: string;
  className?: string;
  children: ReactNode;
};

function Region({ label = 'Loading', className, children }: RegionProps) {
  return (
    <div role="status" aria-busy="true" className={cx(styles.region, className)}>
      <span className={styles.srOnly}>{label}</span>
      {children}
    </div>
  );
}

/* List: avatar plus two text lines per row (notifications). */
type ListSkeletonProps = { rows?: number; label?: string };

export function ListSkeleton({ rows = 5, label }: ListSkeletonProps) {
  return (
    <Region label={label}>
      <ul className={styles.list}>
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className={styles.listItem}>
            <SkeletonBlock width="2.5rem" height="2.5rem" rounded="full" />
            <div className={styles.stack}>
              <SkeletonBlock width="60%" />
              <SkeletonBlock width="35%" height="0.75rem" />
            </div>
          </li>
        ))}
      </ul>
    </Region>
  );
}

/* Form: label plus input for each field, then a button (profile). */
type FormSkeletonProps = { fields?: number; label?: string };

export function FormSkeleton({ fields = 4, label }: FormSkeletonProps) {
  return (
    <Region label={label}>
      <div className={styles.form}>
        {Array.from({ length: fields }, (_, i) => (
          <div key={i} className={styles.stack}>
            <SkeletonBlock width="30%" height="0.875rem" />
            <SkeletonBlock height="2.5rem" />
          </div>
        ))}
        <SkeletonBlock width="8rem" height="2.5rem" />
      </div>
    </Region>
  );
}

/* Stat card: a title line and a large number (dashboard). */
type StatCardSkeletonProps = { label?: string; className?: string };

export function StatCardSkeleton({ label, className }: StatCardSkeletonProps) {
  return (
    <Region label={label} className={cx(styles.card, className)}>
      <div className={styles.stack}>
        <SkeletonBlock width="40%" height="0.875rem" />
        <SkeletonBlock width="50%" height="2rem" />
      </div>
    </Region>
  );
}

/* Table: header row plus body rows. */
type TableSkeletonProps = { rows?: number; columns?: number; label?: string };

export function TableSkeleton({ rows = 5, columns = 4, label }: TableSkeletonProps) {
  const gridStyle: CSSProperties = {
    gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
  };

  return (
    <Region label={label} className={styles.table}>
      <div className={styles.row} style={gridStyle}>
        {Array.from({ length: columns }, (_, c) => (
          <SkeletonBlock key={c} width="70%" height="0.875rem" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className={styles.row} style={gridStyle}>
          {Array.from({ length: columns }, (_, c) => (
            <SkeletonBlock key={c} width="80%" height="0.875rem" />
          ))}
        </div>
      ))}
    </Region>
  );
}