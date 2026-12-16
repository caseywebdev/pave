export class Context {
  context: unknown;
  value: unknown;

  constructor(context: unknown, value?: unknown) {
    this.context = context;
    this.value = value;
  }
}
