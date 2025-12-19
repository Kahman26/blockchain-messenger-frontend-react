class WebSocketServiceClass {
private socket: WebSocket | null = null;
private connecting = false;
private listeners: ((data: any) => void)[] = [];


async connect() {
if (this.socket || this.connecting) return;
this.connecting = true;


const token = localStorage.getItem("access_token");
if (!token) {
this.connecting = false;
return;
}


const raw = import.meta.env.VITE_API_URL || "http://localhost:8000";
const url = new URL(raw.includes("://") ? raw : `http://${raw}`);


const wsUrl = `${url.protocol === "https:" ? "wss" : "ws"}://${url.host}/ws?token=${token}`;


try {
this.socket = new WebSocket(wsUrl);


this.socket.onmessage = (event) => {
try {
const data = JSON.parse(event.data);
this.listeners.forEach((cb) => cb(data));
} catch (_) {}
};


this.socket.onclose = () => {
this.socket = null;
};


this.socket.onerror = () => {
this.socket = null;
};
} finally {
this.connecting = false;
}
}


stream(callback: (data: any) => void) {
this.listeners.push(callback);
return {
unsubscribe: () => {
this.listeners = this.listeners.filter((cb) => cb !== callback);
},
};
}


send(msg: any) {
if (this.socket) {
this.socket.send(JSON.stringify(msg));
}
}
}


const WebSocketService = new WebSocketServiceClass();
export default WebSocketService;