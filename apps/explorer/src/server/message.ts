import * as Data from 'effect/Data';

/** What a failure says, for a refusal or the status read. */
export const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

export class ReadError extends Data.TaggedError('ReadError')<{ message: string }> {
  static from(cause: unknown) { return new ReadError({ message: messageOf(cause) }); }
}
