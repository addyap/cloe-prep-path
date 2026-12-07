export function FooterDisclaimer() {
  return (
    <footer className="mt-12 border-t border-border bg-muted/30">
      <div className="max-w-6xl mx-auto px-5 md:px-10 py-6 text-xs text-muted-foreground text-center md:text-left">
        <p>
          <strong className="text-foreground">CLOE Prep</strong> is an independent, unofficial
          preparation tool. It is not affiliated with, endorsed by, or sponsored by CCI France,
          Réseau CEL, or any official CLOE certification body. All trademarks are the property of
          their respective owners.
        </p>
        <p className="mt-3">
          Part of{" "}
          <a
            href="https://www.antonyaddy.com/ressources-en-ligne"
            className="font-medium text-foreground underline underline-offset-2 hover:no-underline"
          >
            Fluentory by Antony Addy
          </a>{" "}
          — tools for grammar, listening, speaking and exam prep, built by a certified trainer.
        </p>
        <p className="mt-2">
          Website by{" "}
          <a
            href="https://thevitrine.fr/en/"
            target="_blank"
            rel="noopener"
            className="underline underline-offset-2 hover:no-underline"
          >
            The Vitrine
          </a>
        </p>
      </div>
    </footer>
  );
}
