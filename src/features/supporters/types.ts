// What the join form needs from the server (the props of JoinForm, bar the page it is on). Plain
// data, so a loader can return it as it is.
export type JoinFormData = {
  nextNumber: number;
  emailAvailable: boolean;
  emailSenderIsTest: boolean;
  viberUrl?: string;
};
