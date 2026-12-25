import styles from "./loading.module.css";

export default function Loading() {
  return (
    <main
      className={styles.page}
      aria-busy="true"
      aria-label="Loading portfolio"
    >
      <span className={styles.dial} aria-hidden>
        <i />
        <strong>
          anbu<em> / T</em>
        </strong>
      </span>
      <p role="status">Loading portfolio</p>
    </main>
  );
}
