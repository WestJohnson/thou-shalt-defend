// Bundle only the existing local Three.js installation. No runtime imports or CDN.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
window.Engine={T,GLTFLoader,clone,RoomEnvironment};
