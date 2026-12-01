export class FloodDataError extends Error {
  constructor(kind, message) {
    super(message);
    this.name = "FloodDataError";
    this.kind = kind;
  }
}
