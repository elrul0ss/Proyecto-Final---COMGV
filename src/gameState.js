// Estados disponibles del videojuego
export const GameState = Object.freeze({
    MENU: 'MENU',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    GAME_OVER: 'GAME_OVER',
    VICTORY: 'VICTORY'
});

// Transiciones permitidas entre estados
const transitions = {
    MENU: ['PLAYING'],
    PLAYING: ['PAUSED', 'LEVEL_COMPLETE', 'GAME_OVER', 'VICTORY'],
    PAUSED: ['PLAYING', 'MENU'],
    LEVEL_COMPLETE: ['PLAYING', 'MENU'],
    GAME_OVER: ['PLAYING', 'MENU'],
    VICTORY: ['PLAYING', 'MENU']
};

export class GameManager {

    constructor() {

        this.state = GameState.MENU;
        this.previousState = null;

        this.level = 1;
        this.maxLevels = 3;

        this.score = 0;
        this.elapsedTime = 0;
        this.levelTime = 0;
        this.levelDuration = 30;

        this.listeners = new Set();

        // Eventos del teclado (comandos principales del juego)
        this.onKeyDown = (event) => {

            if (event.repeat) return;

            switch (event.code) {

                case 'Enter':

                    if (this.state === GameState.MENU) {
                        this.start();
                    } else if (this.state === GameState.LEVEL_COMPLETE) {
                        this.nextLevel();
                    } else if (this.state === GameState.PAUSED) {
                        this.resume();
                    }

                    break;

                case 'Escape':
                case 'KeyP':

                    if (this.state === GameState.PLAYING) {
                        this.pause();
                    } else if (this.state === GameState.PAUSED) {
                        this.resume();
                    }

                    break;

                case 'KeyR':

                    if (
                        this.state === GameState.PLAYING ||
                        this.state === GameState.PAUSED ||
                        this.state === GameState.GAME_OVER ||
                        this.state === GameState.VICTORY
                    ) {
                        this.resetValues();
                        this.setState(GameState.PLAYING);
                    }

                    break;
            }
        };

        window.addEventListener('keydown', this.onKeyDown);
    }

    // Cambiar el estado del videojuego
    setState(newState) {

        if (this.state === newState) return false;

        const allowed = transitions[this.state] || [];

        if (!allowed.includes(newState)) {
            return false;
        }

        this.previousState = this.state;
        this.state = newState;

        console.log(
            `Estado: ${this.previousState} -> ${this.state}`
        );

        this.listeners.forEach(listener => {
            listener(this.state, this.previousState);
        });

        return true;
    }

    // Iniciar una nueva partida
    start() {

        if (this.state !== GameState.MENU) return;

        this.resetValues();
        this.setState(GameState.PLAYING);
    }

    // Pausar la partida
    pause() {
        this.setState(GameState.PAUSED);
    }

    // Reanudar la partida
    resume() {

        if (this.state === GameState.PAUSED) {
            this.setState(GameState.PLAYING);
        }
    }

    // Actualizar tiempo y puntuacion
    update(deltaTime) {

        if (!this.isPlaying()) return;

        if (!Number.isFinite(deltaTime) || deltaTime < 0) {
            return;
        }

        const time = Math.min(
            deltaTime,
            Math.max(0, this.levelDuration - this.levelTime)
        );

        this.elapsedTime += time;
        this.levelTime += time;

        // 10 puntos por segundo sobrevivido
        this.score = Math.floor(this.elapsedTime * 10);

        if (this.levelTime >= this.levelDuration) {

            if (this.level < this.maxLevels) {

                this.setState(GameState.LEVEL_COMPLETE);

            } else {

                this.victory();
            }
        }
    }

    // Avanzar al siguiente nivel
    nextLevel() {

        if (
            this.state !== GameState.LEVEL_COMPLETE ||
            this.level >= this.maxLevels
        ) return;

        this.level++;
        this.levelTime = 0;

        this.setState(GameState.PLAYING);
    }

    // Finalizar por derrota
    gameOver() {

        if (this.isPlaying()) {
            this.setState(GameState.GAME_OVER);
        }
    }

    // Finalizar por victoria
    victory() {

        if (
            this.isPlaying() &&
            this.level === this.maxLevels &&
            this.levelTime >= this.levelDuration
        ) {
            this.setState(GameState.VICTORY);
        }
    }

    // Reiniciar los valores de la partida
    resetValues() {

        this.level = 1;
        this.score = 0;
        this.elapsedTime = 0;
        this.levelTime = 0;
    }

    // Reiniciar despues de perder o ganar
    restart() {

        if (
            this.state !== GameState.GAME_OVER &&
            this.state !== GameState.VICTORY
        ) return;

        this.resetValues();
        this.setState(GameState.PLAYING);
    }

    // Regresar al menu principal
    backToMenu() {
        this.setState(GameState.MENU);
    }

    // Comprobar si la partida esta activa
    isPlaying() {
        return this.state === GameState.PLAYING;
    }

    // Obtener el tiempo restante del nivel
    getRemainingTime() {

        return Math.max(
            0,
            Math.ceil(this.levelDuration - this.levelTime)
        );
    }

    // Escuchar cambios de estado
    subscribe(listener) {

        this.listeners.add(listener);

        return () => {
            this.listeners.delete(listener);
        };
    }

    // Eliminar eventos y liberar recursos
    dispose() {

        window.removeEventListener(
            'keydown',
            this.onKeyDown
        );

        this.listeners.clear();
    }
}