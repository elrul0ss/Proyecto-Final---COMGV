
import * as THREE from 'three';

// Controlador del movimiento del jugador
export class PlayerController {

    constructor(model, options = {}) {

        this.model = model;
        this.speed = options.speed ?? 6;
        this.enabled = true;

        // Limites configurables de la plataforma
        this.bounds = {
            minX: options.minX ?? -8,
            maxX: options.maxX ?? 8,
            minZ: options.minZ ?? -4,
            maxZ: options.maxZ ?? 4
        };

        this.initialPosition = model.position.clone();

        this.keys = {};
        this.direction = new THREE.Vector3();

        this.controls = [
            'KeyW', 'KeyA', 'KeyS', 'KeyD',
            'ArrowUp', 'ArrowDown',
            'ArrowLeft', 'ArrowRight'
        ];

        this.onKeyDown = (event) => {
            if (this.controls.includes(event.code)) {
                event.preventDefault();
                this.keys[event.code] = true;
            }
        };

        this.onKeyUp = (event) => {
            this.keys[event.code] = false;
        };

        this.onBlur = () => {
            this.keys = {};
        };

        window.addEventListener('keydown', this.onKeyDown);
        window.addEventListener('keyup', this.onKeyUp);
        window.addEventListener('blur', this.onBlur);
    }

    // Actualizar el movimiento en cada fotograma
    update(deltaTime) {

        if (!this.enabled) return;

        this.direction.set(0, 0, 0);

        // Avanzar
        if (this.keys.KeyW || this.keys.ArrowUp) {
            this.direction.z -= 1;
        }

        // Retroceder
        if (this.keys.KeyS || this.keys.ArrowDown) {
            this.direction.z += 1;
        }

        // Izquierda
        if (this.keys.KeyA || this.keys.ArrowLeft) {
            this.direction.x -= 1;
        }

        // Derecha
        if (this.keys.KeyD || this.keys.ArrowRight) {
            this.direction.x += 1;
        }

        // Evitar mayor velocidad en diagonal
        if (this.direction.lengthSq() > 0) {

            this.direction.normalize();

            this.model.position.addScaledVector(
                this.direction,
                this.speed * deltaTime
            );
        }

        // Evitar que el jugador salga de la plataforma
        this.model.position.x = THREE.MathUtils.clamp(
            this.model.position.x,
            this.bounds.minX,
            this.bounds.maxX
        );

        this.model.position.z = THREE.MathUtils.clamp(
            this.model.position.z,
            this.bounds.minZ,
            this.bounds.maxZ
        );
    }

    // Activar o desactivar el movimiento
    setEnabled(enabled) {
        this.enabled = enabled;
        this.keys = {};
    }

    // Reiniciar la posicion del jugador
    reset() {
        this.model.position.copy(this.initialPosition);
        this.keys = {};
    }

    // Eliminar eventos cuando ya no se utilicen
    dispose() {
        window.removeEventListener('keydown', this.onKeyDown);
        window.removeEventListener('keyup', this.onKeyUp);
        window.removeEventListener('blur', this.onBlur);
    }
}
