declare module 'aes-js' {
  type Bytes = Uint8Array;
  const aesjs: {
    Counter: new (initial: number) => unknown;
    ModeOfOperation: {
      ctr: new (key: Bytes, counter: unknown) => { encrypt(data: Bytes): Bytes; decrypt(data: Bytes): Bytes };
    };
    utils: {
      hex: { toBytes(text: string): Bytes; fromBytes(bytes: Bytes): string };
      utf8: { toBytes(text: string): Bytes; fromBytes(bytes: Bytes): string };
    };
  };
  export default aesjs;
}
