import type { Route } from "./+types/home";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Who Is In" }];
}

export function loader({ context }: Route.LoaderArgs) {
  return {
    environment: context.cloudflare.env.ENVIRONMENT,
  };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <main>
      <h1>Who Is In</h1>
      <p>
        Group buying for homeowner communities. This preview is running in the{" "}
        <code>{loaderData.environment}</code> environment.
      </p>
      <p>
        Health check: <a href="/api/health">/api/health</a>
      </p>
    </main>
  );
}
