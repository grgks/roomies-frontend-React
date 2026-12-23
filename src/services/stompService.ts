import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { API_BASE_URL } from '@/utils/constants';


//singleton pattern.module-level variable/only one connection for the app
let client: Client | null = null;


//callback for every time notification comes
export const connectStomp = (
    onNotification: (notification: unknown) => void
) => {

    // guard: if a client already exists, tear it down before creating a new one
    // prevents orphaned connections accumulating on re-mount / re-connect
    if (client) {
        client.deactivate().catch(err =>
            console.error('[STOMP] Deactivate failed', err)); // old connection cleanup
        client = null;
    }

    client = new Client({

        //creates sockJs connection.browser sends automatically cookiee on handshake and spring identify user
        webSocketFactory: () => {
        const socket = new SockJS(`${API_BASE_URL}/ws`);
        return socket;
        },

        reconnectDelay: 5000,

        //when connect subscribe to /usr/queue/notifications. private channel for specific user.
        // Spring auto connect correct user with keycloak
        onConnect: () => {
            console.info('[STOMP] Connected');
            client?.subscribe('/user/queue/notifications', (message) => {
                // a malformed message is skipped; the connection keeps working for the next ones.
                // try covers ONLY the parse: an error in onNotification must not be mislabelled as a parse error
                let notification: unknown;
                try {
                    notification = JSON.parse(message.body);
                } catch (err) {
                    console.error('[STOMP] Could not parse notification', err);
                    return;
                }
                onNotification(notification);  //from NotificationContext
            });
        },


        onDisconnect: () => {
            console.info('[STOMP] Disconnected');
        },

        onStompError: (frame) => {
            console.warn('[STOMP] Error', frame);
        },
    });

    client.activate();
};

export const disconnectStomp = () => {
    client?.deactivate().catch(err =>
        console.error('[STOMP] Deactivate failed', err)); // cleanup: nothing to show the user
    client = null;
};