export function serializeBigInts<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_, v: unknown) => {
      if (typeof v === "bigint") {
        return v.toString();
      }
      return v;
    })
  ) as T;
}

