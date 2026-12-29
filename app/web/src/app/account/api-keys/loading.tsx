import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const keyRows = [0, 1, 2];

export default function ApiKeysLoading() {
  return (
    <div
      role="status"
      aria-label="Loading API keys"
      aria-busy="true"
      className="w-full max-w-6xl pb-24 font-sans"
    >
      <span className="sr-only">Loading API keys...</span>

      <header className="mb-10">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
          API Keys
        </h1>
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          Manage your account&apos;s API keys
        </p>
      </header>

      <div className="grid gap-5 xl:grid-cols-[minmax(17rem,21.25rem)_minmax(0,45.25rem)]">
        <div className="pt-1">
          <h2 className="text-sm font-semibold text-foreground">Keys</h2>
          <p className="mt-2 max-w-sm text-xs leading-5 text-muted-foreground">
            One account subscription covers all organizations you own. Usage limits are shared across them.
          </p>
        </div>

        <Card className="w-full max-w-[420px] gap-[3px] rounded-[17px] border-0 bg-card p-[7px] ring-0">
          <div
            aria-hidden="true"
            className="aspect-[704/149] w-full rounded-[12px] bg-card"
            style={{
              backgroundImage: "url('/api-key-card-dither.svg')",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
              backgroundSize: "min(100%, 704px) auto",
            }}
          />

          <CardHeader className="flex h-[58px] items-center justify-between gap-2 px-[13px] pt-5 pb-[10px]">
            <CardTitle className="font-sans text-[21px] leading-[26px] font-medium">
              API Key
            </CardTitle>
            <Skeleton className="h-7 w-[109px] rounded-[10px] bg-white/[0.08]" />
          </CardHeader>

          <CardContent className="flex flex-col gap-1.5 p-0">
            {keyRows.map((row) => (
              <div
                key={row}
                className="flex flex-col gap-1 rounded-[10px] bg-background p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <Skeleton className="mt-1 h-5 w-28 bg-white/[0.08]" />
                  <Skeleton className="size-8 rounded-md bg-white/[0.08]" />
                </div>
                <div className="mt-1 flex min-w-0 items-center gap-1">
                  <Skeleton className="h-7 w-40 max-w-[calc(100%-5rem)] rounded-[8px] bg-white/[0.06]" />
                  <Skeleton className="size-8 shrink-0 rounded-md bg-white/[0.06]" />
                  <Skeleton className="size-8 shrink-0 rounded-md bg-white/[0.06]" />
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <div className="flex gap-2">
                    <Skeleton className="h-5 w-14 rounded-md bg-white/[0.08]" />
                    <Skeleton className="h-5 w-14 rounded-md bg-white/[0.08]" />
                    {row > 0 && <Skeleton className="h-5 w-14 rounded-md bg-white/[0.08]" />}
                  </div>
                  <Skeleton className="h-3 w-28 bg-white/[0.06]" />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
