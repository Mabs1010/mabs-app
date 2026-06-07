// Socket service - real-time features available in production build
// socket.io-client is not compatible with Expo Go

let socket: any = null;

export const connectSocket = () => { return null; };
export const disconnectSocket = () => {};
export const joinRideRoom = (_rideId: string) => {};
export const joinDriverRoom = (_driverId: string) => {};
export const sendDriverLocation = (_driverId: string, _rideId: string, _lat: number, _lng: number) => {};
export const sendChatMessage = (_rideId: string, _senderId: string, _senderType: string, _message: string) => {};
export const onDriverLocation = (_callback: any) => () => {};
export const onRideStatusChange = (_event: string, _callback: any) => () => {};
export const onChatMessage = (_callback: any) => () => {};
export const getSocket = () => null;
