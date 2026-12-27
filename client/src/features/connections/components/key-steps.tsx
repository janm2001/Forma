export function KeySteps({ name, href, setting }: { name: string; href: string; setting: string }) {
  return (
    <ol>
      <li>
        Get your personal key from{" "}
        <a href={href} target="_blank" rel="noreferrer">
          {name} ↗
        </a>
      </li>
      <li>
        Set <code>{setting}</code> in <code>api/.env</code>. If there is no such file, copy{" "}
        <code>api/.env.example</code>.
      </li>
      <li>Restart Forma.</li>
    </ol>
  );
}
