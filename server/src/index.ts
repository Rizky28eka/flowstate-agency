import { httpServer } from './app';

const PORT = process.env.PORT || 5000;

// Set HOST=127.0.0.1 behind a reverse proxy.
httpServer.listen(Number(PORT), process.env.HOST, () => {
    console.log(`Server running on port ${PORT}`);
});
