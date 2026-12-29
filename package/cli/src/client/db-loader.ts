let dbModulePromise: Promise<typeof import("db")> | undefined;

export function loadDatabasePackage(): Promise<typeof import("db")> {
  if (!dbModulePromise) {
    dbModulePromise = (async () => {
      const { register } = await import("tsx/esm/api");
      register();
      return import("db");
    })();
  }

  return dbModulePromise;
}
