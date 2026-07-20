/*import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';


let scene, camera, renderer, clock, controls, hemiLight;
let nomAvatarActuel = 'timmy'; // Valeur par défaut
let mixer, actions = {}, activeAction;
let robot; 

// Core Variables du Jeu de Mémorisation
let dalles = [];
let sequence = [];
let sequenceJoueur = [];
let etapeJeu = "ATTENTE"; 
let indexLumineux = 0;

// Variables de déplacement & orientation du robot
let positionCibleRobot = new THREE.Vector3(0, 0.05, 0.2); 
let cibleRegardRobot = new THREE.Vector3(0, 0.5, 2); 
let lookTargetSmooth = new THREE.Vector3(0, 0.5, 2);
const VITESSE_DEPLACEMENT_ROBOT = 12; 

// Variables Caméra & Secousse
let intensiteSecousse = 0; 
let positionInitialeCamera = new THREE.Vector3(0, 4.5, 5.5);

// --- LUMIÈRES DU CLUB BOÎTE DE NUIT ---
let spotLight1, spotLight2;
let targetSpot1, targetSpot2;
let hemiLight; 

// Configuration Dynamique & Mécaniques de Score
let nbrDallesChoisi = 4;
let vies = 3;
let niveauActuel = 1;
let vitesseFlash = 600; 
let score = 0;
let highscore = 0;
let comboCount = 0;
let tempsDernierClic = 0;

// Système de Particules
let systemesParticules = [];

// --- CORRECTION : PALETTE HIGH-CONTRAST ULTRA VISIBLE ---
// Normal : très sombre / Brillant : blanc cassé saturé de la couleur d'origine
const COULEURS = [
    { normal: 0x000088, brillant: 0xaaccff }, // Bleu Foncé -> Bleu Électrique Blanc
    { normal: 0x880022, brillant: 0xffaacc }, // Rouge Sombre -> Rose Bonbon Fluo
    { normal: 0x006611, brillant: 0xaaffcc }, // Vert Forêt -> Menthe Néon
    { normal: 0x886600, brillant: 0xffeebb }, // Ambre Terne -> Jaune Pastel Flash
    { normal: 0x440088, brillant: 0xeebbff }, // Violet Nuit -> Mauve Lumineux
    { normal: 0x006666, brillant: 0xaaffff }, // Turquoise Sombre -> Cyan Givré
    { normal: 0x884400, brillant: 0xffddbb }, // Marron Cuivré -> Pêche Éclatant
    { normal: 0x555555, brillant: 0xffffff }  // Gris Foncé -> Blanc Pur Cristal
];

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

init();
animate();

function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020205); 
    scene.fog = new THREE.FogExp2(0x020205, 0.05); 
    clock = new THREE.Clock();

    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 100);
    camera.position.copy(positionInitialeCamera); 

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    document.body.appendChild(renderer.domElement);

    // --- CORRECTION 1 : AMÉLIORATION ÉCLAIRAGE (CONFORT VISUEL) ---
    hemiLight = new THREE.HemisphereLight(0xe0e0ff, 0x101020, 1.2);
    scene.add(hemiLight);

    // Spots avec pénombre pour des bords plus doux
    spotLight1 = new THREE.SpotLight(0xff00aa, 1.2, 20, Math.PI / 6, 0.8, 1);
    spotLight1.position.set(-3, 6, 1.4);
    spotLight1.penumbra = 0.8;
    scene.add(spotLight1);
    
    targetSpot1 = new THREE.Object3D();
    scene.add(targetSpot1);
    spotLight1.target = targetSpot1;

    spotLight2 = new THREE.SpotLight(0x00ffff, 1.2, 20, Math.PI / 6, 0.8, 1);
    spotLight2.position.set(3, 6, 1.4);
    spotLight2.penumbra = 0.8;
    scene.add(spotLight2);

    targetSpot2 = new THREE.Object3D();
    scene.add(targetSpot2);
    spotLight2.target = targetSpot2;

    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(100, 100), 
        new THREE.MeshStandardMaterial({ color: 0x050510, roughness: 0.5, metalness: 0.2 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    creerEtoiles();
    creerArene(); 
    genererPlateauDalles(nbrDallesChoisi);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.5, 1.5); 
    controls.update();

    // Remplacez tout le bloc "const loader = new FBXLoader(); ... });" dans init() par :
    chargerRobot(nomAvatarActuel);

    window.addEventListener('resize', onWindowResize);
    window.addEventListener('click', onDocumentMouseDown);
}

function creerArene() {
    const geometrySocle = new THREE.BoxGeometry(4.6, 0.05, 3.6);
    const materialSocle = new THREE.MeshStandardMaterial({ color: 0x0b0b14, roughness: 0.4, metalness: 0.6 });
    const socle = new THREE.Mesh(geometrySocle, materialSocle);
    socle.position.set(0, 0.025, 1.4); 
    socle.receiveShadow = true;
    socle.castShadow = true;
    scene.add(socle);

    const neonColor = 0x00ffcc;
    const geometryBordLongue = new THREE.BoxGeometry(4.6, 0.06, 0.06);
    const geometryBordCourte = new THREE.BoxGeometry(0.06, 0.06, 3.6);
    const materialNeon = new THREE.MeshStandardMaterial({ color: neonColor, emissive: neonColor, emissiveIntensity: 1.2 });

    const bordBack = new THREE.Mesh(geometryBordLongue, materialNeon); bordBack.position.set(0, 0.06, -0.4); scene.add(bordBack);
    const bordFront = new THREE.Mesh(geometryBordLongue, materialNeon); bordFront.position.set(0, 0.06, 3.2); scene.add(bordFront);
    const bordLeft = new THREE.Mesh(geometryBordCourte, materialNeon); bordLeft.position.set(-2.3, 0.06, 1.4); scene.add(bordLeft);
    const bordRight = new THREE.Mesh(geometryBordCourte, materialNeon); bordRight.position.set(2.3, 0.06, 1.4); scene.add(bordRight);
}

function genererPlateauDalles(totalDalles) {
    dalles.forEach(dalle => scene.remove(dalle));
    dalles = [];
    
    // Si 2 dalles -> 1 rangée de 2, si 4 -> 2x2, si 8 -> 2x4
    const colonnes = (totalDalles === 2) ? 2 : 4;
    const geometryDalle = new THREE.BoxGeometry(0.7, 0.1, 0.7); 
    
    for (let i = 0; i < totalDalles; i++) {
        const material = new THREE.MeshStandardMaterial({ color: COULEURS[i % COULEURS.length].normal });
        const dalle = new THREE.Mesh(geometryDalle, material);
        
        const rangee = Math.floor(i / colonnes);
        const indexDansRangee = i % colonnes;
        
        // Centrage dynamique
        const posX = (indexDansRangee - (colonnes - 1) / 2) * 0.9;
        const posZ = 1.2 + (rangee * 0.9);
        
        dalle.position.set(posX, 0.05, posZ);
        dalle.userData = { id: i, estActive: false, couleurCible: COULEURS[i % COULEURS.length].normal, emissiveCible: COULEURS[i % COULEURS.length].normal };
        scene.add(dalle);
        dalles.push(dalle);
    }
}

// Remplacez votre fonction actuelle par celle-ci :
window.selectNbrDalles = function(nbr, event) {
    if (!event) return; // Sécurité
    nbrDallesChoisi = nbr;
    
    // Mise à jour visuelle des boutons
    const boutons = event.target.parentElement.querySelectorAll('button');
    boutons.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    genererPlateauDalles(nbrDallesChoisi);
}

function creerExplosionParticules(position, couleurHex) {
    const nbrParticules = 25;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(nbrParticules * 3);
    const vitesses = [];

    for (let i = 0; i < nbrParticules; i++) {
        positions[i * 3] = position.x;
        positions[i * 3 + 1] = position.y + 0.05;
        positions[i * 3 + 2] = position.z;

        vitesses.push({
            x: (Math.random() - 0.5) * 4,
            y: Math.random() * 3 + 2,
            z: (Math.random() - 0.5) * 4
        });
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
        color: couleurHex,
        size: 0.06,
        transparent: true,
        opacity: 1.0,
        blending: THREE.AdditiveBlending
    });

    const systeme = new THREE.Points(geometry, material);
    scene.add(systeme);

    systemesParticules.push({
        mesh: systeme,
        vitesses: vitesses,
        tempsVie: 0.6,
        tempsMax: 0.6
    });
}

function deplacerRobotVersDalle(idDalle) {
    const dalleCible = dalles[idDalle];
    if (!dalleCible || !robot) return;

    positionCibleRobot.set(dalleCible.position.x, 0.05, dalleCible.position.z);
    cibleRegardRobot.set(dalleCible.position.x, 0.05, dalleCible.position.z);
    robot.lookAt(cibleRegardRobot);

    changerAnimation('Jump', true);

    setTimeout(() => {
        dalleCible.scale.y = 0.4; 
        intensiteSecousse = 0.05; 
        creerExplosionParticules(dalleCible.position, COULEURS[idDalle].brillant);
    }, 180); 
}

// --- ENGINE DU JEU ---
window.demarrerJeu = function(vitesseChoisie) {
    niveauActuel = vitesseChoisie;
    vies = 3;
    score = 0;
    comboCount = 0;
    sequence = [];
    
    document.getElementById('score-txt').innerText = "0000";
    document.getElementById('combo-tag').style.display = "none";
    
    if (niveauActuel === 1) vitesseFlash = 700;   
    if (niveauActuel === 2) vitesseFlash = 450;   
    if (niveauActuel === 3) vitesseFlash = 300;   
    if (niveauActuel === 4) vitesseFlash = 160;   

    document.getElementById('menu-ui').style.display = "none";
    mettreAjourAffichageVies();
    
    positionCibleRobot.set(0, 0.05, 0.2);
    cibleRegardRobot.set(0, 0.5, 2);
    if(robot) robot.lookAt(cibleRegardRobot);
    
    changerAnimation('Idle');
    ajouterEtapeSequence();
}

function mettreAjourAffichageVies() {
    let coeurs = "";
    for (let i = 0; i < vies; i++) {
        coeurs += "❤️ ";
    }
    if (vies === 0) coeurs = "💀 GAME OVER";
    document.getElementById('vies-container').innerText = "LIVES: " + coeurs;
}

function ajouterEtapeSequence() {
    sequence.push(Math.floor(Math.random() * nbrDallesChoisi));
    jouerSequence();
}

function jouerSequence() {
    etapeJeu = "MEMORISATION";
    document.getElementById('status').innerText = "MEMORIZING SEQUENCE...";
    indexLumineux = 0;
    
    positionCibleRobot.set(0, 0.05, 0.2);
    cibleRegardRobot.set(0, 0.5, 2);
    changerAnimation('Idle');

    allumerProchaineDalle();
}

function allumerProchaineDalle() {
    if (indexLumineux >= sequence.length) {
        etapeJeu = "JOUEUR";
        sequenceJoueur = [];
        tempsDernierClic = clock.getElapsedTime();
        document.getElementById('status').innerText = "YOUR TURN! REPEAT THE PATTERN";
        return;
    }

    let idDalle = sequence[indexLumineux];
    
    if (robot && dalles[idDalle]) {
        cibleRegardRobot.set(dalles[idDalle].position.x, 0.5, dalles[idDalle].position.z);
    }

    flasherDalle(idDalle, vitesseFlash, () => {
        indexLumineux++;
        setTimeout(allumerProchaineDalle, vitesseFlash * 0.4); 
    });
}

// --- AMÉLIORATION : FLASH INTENSIFIÉ CYBERPUNK ---
function flasherDalle(id, duree, callback) {
    const dalle = dalles[id];
    if (!dalle) return;

    // On déclenche l'animation pour une durée définie
    dalle.userData.estActive = true; 
    dalle.userData.tempsAnimation = 0.5; // Durée de l'effet visuel en secondes
    
    dalle.userData.couleurCible = COULEURS[id].brillant;
    dalle.userData.emissiveCible = COULEURS[id].brillant;

    setTimeout(() => {
        dalle.userData.estActive = false;
        dalle.userData.couleurCible = COULEURS[id].normal;
        dalle.userData.emissiveCible = COULEURS[id].normal;
        if (callback) callback();
    }, duree);
}

function onDocumentMouseDown(event) {
    if (etapeJeu !== "JOUEUR") return;

    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);

    const intersects = raycaster.intersectObjects(dalles);

    if (intersects.length > 0) {
        const idDalle = intersects[0].object.userData.id;
        
        deplacerRobotVersDalle(idDalle);
        flasherDalle(idDalle, 200);
        sequenceJoueur.push(idDalle);
        verifierChoixJoueur();
    }
}

function verifierChoixJoueur() {
    const indexActuel = sequenceJoueur.length - 1;
    const tempsActuel = clock.getElapsedTime();
    const delaiReponse = tempsActuel - tempsDernierClic;
    tempsDernierClic = tempsActuel;

    if (sequenceJoueur[indexActuel] !== sequence[indexActuel]) {
        vies--;
        comboCount = 0; 
        document.getElementById('combo-tag').style.display = "none";
        mettreAjourAffichageVies();
        
        intensiteSecousse = 0.25;
        changerAnimation('Jump', true); 

        if (vies <= 0) {
            etapeJeu = "PERDU";
            document.getElementById('status').innerText = "HACK FAILED! CORE ACCESS DENIED.";
            if (score > highscore) highscore = score;
            document.getElementById('highscore-txt').innerText = String(highscore).padStart(4, '0');

            setTimeout(() => {
                document.getElementById('menu-ui').style.display = "block";
                document.getElementById('status').innerText = "Configure security parameters...";
            }, 1500);
        } else {
            etapeJeu = "ATTENTE";
            document.getElementById('status').innerText = "BREACH DETECTED! RETRYING PATTERN...";
            setTimeout(() => {
                positionCibleRobot.set(0, 0.05, 0.2);
                cibleRegardRobot.set(0, 0.5, 2);
                if(robot) robot.lookAt(cibleRegardRobot);
                changerAnimation('Idle');
                jouerSequence(); 
            }, 1200);
        }
        return;
    }

    comboCount++;
    let multiplicateur = 1;
    if (comboCount > 8) multiplicateur = 3;
    else if (comboCount > 4) multiplicateur = 2;

    let pointsGagnes = 10 * multiplicateur;
    if (delaiReponse < 0.8) pointsGagnes += 5; 
    
    score += pointsGagnes;
    document.getElementById('score-txt').innerText = String(score).padStart(4, '0');

    const comboTag = document.getElementById('combo-tag');
    if (multiplicateur > 1) {
        comboTag.innerText = `MULT X${multiplicateur} 🔥`;
        comboTag.style.display = "block";
        comboTag.style.transform = "translateX(-50%) scale(1.2)";
        setTimeout(() => comboTag.style.transform = "translateX(-50%) scale(1)", 100);
    }

    if (sequenceJoueur.length === sequence.length) {
        etapeJeu = "ATTENTE";
        document.getElementById('status').innerText = "SEQUENCE CLEARED!";
        
        positionCibleRobot.set(0, 0.05, 0.2);
        cibleRegardRobot.set(0, 0.5, 2); 

        if (sequence.length % 2 === 0) {
            setTimeout(() => {
                changerAnimation('Dance');
                
                setTimeout(() => {
                    changerAnimation('Idle');
                    setTimeout(ajouterEtapeSequence, 400);
                }, 2000);
            }, 350);
        } else {
            setTimeout(() => {
                changerAnimation('Idle');
                setTimeout(ajouterEtapeSequence, 500);
            }, 350);
        }
    }
}

// --- UTILITIES ET LOADERS ---
function loadAnimation(loader, path, name) {
    loader.load(path, function (anim) {
        if (anim.animations && anim.animations.length > 0) {
            const clip = anim.animations[0];
            clip.name = name; 
            actions[name] = mixer.clipAction(clip);
        }
    });
}

function changerAnimation(name, forceReset = false) {
    if (!actions[name]) return;
    if (activeAction && activeAction !== actions[name]) activeAction.fadeOut(0.2);
    
    activeAction = actions[name];
    if (forceReset) activeAction.reset();
    activeAction.fadeIn(0.2).play();
}

function creerEtoiles() {
    const starsGeometry = new THREE.BufferGeometry();
    const starsCount = 1000;
    const starsPositions = new Float32Array(starsCount * 3);
    for (let i = 0; i < starsCount * 3; i++) {
        starsPositions[i] = (Math.random() - 0.5) * 60; 
    }
    starsGeometry.setAttribute('position', new THREE.BufferAttribute(starsPositions, 3));
    const starsMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.08, transparent: true, opacity: 0.9 });
    const starField = new THREE.Points(starsGeometry, starsMaterial);
    scene.add(starField);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// --- BOUCLE D'ANIMATION ET RENDU FRAME ---
function animate() {
    requestAnimationFrame(animate);
    const dt = clock.getDelta();
    const tempsTotal = clock.getElapsedTime(); // Obligatoire pour calculer l'oscillation

    if (mixer) mixer.update(dt);

    // 1. Mouvement de bascule fluide des dalles
    const tempsOscillation = tempsTotal * 10; 
    
    dalles.forEach(dalle => {
    // 1. Gestion de l'échelle (pour l'effet de clic)
    dalle.scale.y = THREE.MathUtils.lerp(dalle.scale.y, 1.0, 0.1);

    // 2. LOGIQUE DE BASCULE :
    // On définit une cible de rotation basée sur l'activation
    // Si active, on oscille, sinon on revient à 0
    let rotationCible = dalle.userData.estActive ? Math.sin(tempsOscillation * 2) * 0.2 : 0;
    
    // On applique la rotation cible
    dalle.rotation.x = rotationCible; 

    // 3. Éclat lumineux
    if (dalle.userData.estActive) {
        dalle.material.emissiveIntensity = 3.0 + Math.sin(tempsOscillation * 5) * 2.0;
    } else {
        dalle.material.emissiveIntensity = THREE.MathUtils.lerp(dalle.material.emissiveIntensity, 0.1, 0.1);
    }
    
    // 4. Interpolation couleur
    dalle.material.color.lerp(new THREE.Color(dalle.userData.couleurCible), 10 * dt);
    dalle.material.emissive.lerp(new THREE.Color(dalle.userData.emissiveCible), 10 * dt);
});

    // 2. Mouvement du Robot
    if (robot) {
        robot.position.lerp(positionCibleRobot, VITESSE_DEPLACEMENT_ROBOT * dt);
        lookTargetSmooth.lerp(cibleRegardRobot, 10 * dt);
        robot.lookAt(lookTargetSmooth.x, robot.position.y, lookTargetSmooth.z);
    }

    // 3. Animation des Spots
    let estEnTrainDeDanser = (activeAction === actions['Dance']);
    let vitesseBalayage = estEnTrainDeDanser ? 12.0 : 2.5; 
    let amplitudeBalayage = estEnTrainDeDanser ? 3.0 : 2.2;  

    if (targetSpot1 && targetSpot2) {
        targetSpot1.position.x = Math.sin(tempsTotal * vitesseBalayage) * amplitudeBalayage;
        targetSpot2.position.x = Math.sin(tempsTotal * vitesseBalayage + Math.PI) * amplitudeBalayage;
    }

    // 4. Secousse de la caméra
    if (intensiteSecousse > 0.005) {
        camera.position.x = positionInitialeCamera.x + (Math.random() - 0.5) * intensiteSecousse;
        camera.position.y = positionInitialeCamera.y + (Math.random() - 0.5) * intensiteSecousse;
        camera.position.z = positionInitialeCamera.z + (Math.random() - 0.5) * intensiteSecousse;
        intensiteSecousse *= 0.9; 
    } else {
        camera.position.copy(positionInitialeCamera);
    }

    // 5. Mise à jour des particules
    for (let i = systemesParticules.length - 1; i >= 0; i--) {
        const p = systemesParticules[i];
        p.tempsVie -= dt;
        if (p.tempsVie <= 0) {
            scene.remove(p.mesh);
            p.mesh.geometry.dispose();
            p.mesh.material.dispose();
            systemesParticules.splice(i, 1);
        } else {
            const positions = p.mesh.geometry.attributes.position.array;
            for (let j = 0; j < p.vitesses.length; j++) {
                positions[j * 3] += p.vitesses[j].x * dt;
                p.vitesses[j].y -= 9.81 * dt; 
                positions[j * 3 + 1] += p.vitesses[j].y * dt;
                positions[j * 3 + 2] += p.vitesses[j].z * dt;
            }
            p.mesh.geometry.attributes.position.needsUpdate = true;
            p.mesh.material.opacity = p.tempsVie / p.tempsMax;
        }
    }

    controls.update();
    renderer.render(scene, camera);
}

window.changerAvatar = function(nom, event) {
    nomAvatarActuel = nom;
    
    // Mise à jour visuelle des boutons
    const boutons = event.target.parentElement.querySelectorAll('button');
    boutons.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    // Appel du chargement
    chargerRobot(nom);
}

function chargerRobot(nom) {
    const loader = new FBXLoader();
    // Le nom ici doit correspondre au fichier dans le dossier assets/
    loader.load(`assets/${nom}.fbx`, function (character) {
        if (robot) scene.remove(robot);
        robot = character; 
        robot.scale.setScalar(0.01);
        robot.position.copy(positionCibleRobot); 
        scene.add(robot);

        mixer = new THREE.AnimationMixer(robot);
        
        // ATTENTION : Si vos fichiers d'animation s'appellent "Idle xbot.fbx"
        // Le code suivant est correct :
        loadAnimation(loader, `assets/Idle ${nom}.fbx`, 'Idle');
        loadAnimation(loader, `assets/Belly Dance ${nom}.fbx`, 'Dance');
        loadAnimation(loader, `assets/Jumping ${nom}.fbx`, 'Jump');
        
        setTimeout(() => { changerAnimation('Idle'); }, 500);
    }, undefined, function (error) {
        console.error("Erreur de chargement :", error);
    });
}

window.changerFond = function(mode, event) {
    if (!event) return;
    const boutons = event.target.parentElement.querySelectorAll('button');
    boutons.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    const isDark = (mode === 'dark');
    const color = isDark ? 0x020205 : 0xffd1dc;
    
    scene.background = new THREE.Color(color);
    scene.fog.color = new THREE.Color(color);
    hemiLight.intensity = isDark ? 1.2 : 0.6;
    document.body.style.backgroundColor = isDark ? '#020205' : '#ffd1dc';
};*/

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';


let scene, camera, renderer, clock, controls, hemiLight;
let nomAvatarActuel = 'timmy'; // Valeur par défaut
let mixer, actions = {}, activeAction;
let robot; 

// Core Variables du Jeu de Mémorisation
let dalles = [];
let sequence = [];
let sequenceJoueur = [];
let etapeJeu = "ATTENTE"; 
let indexLumineux = 0;

// Variables de déplacement & orientation du robot
let positionCibleRobot = new THREE.Vector3(0, 0.05, 0.2); 
let cibleRegardRobot = new THREE.Vector3(0, 0.5, 2); 
let lookTargetSmooth = new THREE.Vector3(0, 0.5, 2);
const VITESSE_DEPLACEMENT_ROBOT = 12; 

// Variables Caméra & Secousse
let intensiteSecousse = 0; 
let positionInitialeCamera = new THREE.Vector3(0, 4.5, 5.5);

// --- LUMIÈRES DU CLUB BOÎTE DE NUIT ---
let spotLight1, spotLight2;
let targetSpot1, targetSpot2;
// (hemiLight est déjà déclarée en haut du fichier, on ne la redéclare pas ici)

// Mapping entre le nom interne d'un avatar (utilisé dans les boutons du menu)
// et le préfixe réel des fichiers .fbx dans le dossier assets/
const NOMS_FICHIERS_AVATAR = {
    timmy: 'timmy',
    xbot: 'X Bot'
};

// Configuration Dynamique & Mécaniques de Score
let nbrDallesChoisi = 4;
let vies = 3;
let niveauActuel = 1;
let vitesseFlash = 600; 
let score = 0;
let highscore = 0;
let comboCount = 0;
let tempsDernierClic = 0;

// Système de Particules
let systemesParticules = [];

// --- CORRECTION : PALETTE HIGH-CONTRAST ULTRA VISIBLE ---
// Normal : très sombre / Brillant : blanc cassé saturé de la couleur d'origine
const COULEURS = [
    { normal: 0x000088, brillant: 0xaaccff }, // Bleu Foncé -> Bleu Électrique Blanc
    { normal: 0x880022, brillant: 0xffaacc }, // Rouge Sombre -> Rose Bonbon Fluo
    { normal: 0x006611, brillant: 0xaaffcc }, // Vert Forêt -> Menthe Néon
    { normal: 0x886600, brillant: 0xffeebb }, // Ambre Terne -> Jaune Pastel Flash
    { normal: 0x440088, brillant: 0xeebbff }, // Violet Nuit -> Mauve Lumineux
    { normal: 0x006666, brillant: 0xaaffff }, // Turquoise Sombre -> Cyan Givré
    { normal: 0x884400, brillant: 0xffddbb }, // Marron Cuivré -> Pêche Éclatant
    { normal: 0x555555, brillant: 0xffffff }  // Gris Foncé -> Blanc Pur Cristal
];

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

init();
animate();

function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020205); 
    scene.fog = new THREE.FogExp2(0x020205, 0.05); 
    clock = new THREE.Clock();

    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 100);
    camera.position.copy(positionInitialeCamera); 

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    document.body.appendChild(renderer.domElement);

    // --- CORRECTION 1 : AMÉLIORATION ÉCLAIRAGE (CONFORT VISUEL) ---
    hemiLight = new THREE.HemisphereLight(0xe0e0ff, 0x101020, 1.2);
    scene.add(hemiLight);

    // Spots avec pénombre pour des bords plus doux
    spotLight1 = new THREE.SpotLight(0xff00aa, 1.2, 20, Math.PI / 6, 0.8, 1);
    spotLight1.position.set(-3, 6, 1.4);
    spotLight1.penumbra = 0.8;
    scene.add(spotLight1);
    
    targetSpot1 = new THREE.Object3D();
    scene.add(targetSpot1);
    spotLight1.target = targetSpot1;

    spotLight2 = new THREE.SpotLight(0x00ffff, 1.2, 20, Math.PI / 6, 0.8, 1);
    spotLight2.position.set(3, 6, 1.4);
    spotLight2.penumbra = 0.8;
    scene.add(spotLight2);

    targetSpot2 = new THREE.Object3D();
    scene.add(targetSpot2);
    spotLight2.target = targetSpot2;

    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(100, 100), 
        new THREE.MeshStandardMaterial({ color: 0x050510, roughness: 0.5, metalness: 0.2 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    creerEtoiles();
    creerArene(); 
    genererPlateauDalles(nbrDallesChoisi);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.5, 1.5); 
    controls.update();

    chargerRobot(nomAvatarActuel);

    window.addEventListener('resize', onWindowResize);
    window.addEventListener('click', onDocumentMouseDown);
}

function creerArene() {
    const geometrySocle = new THREE.BoxGeometry(4.6, 0.05, 3.6);
    const materialSocle = new THREE.MeshStandardMaterial({ color: 0x0b0b14, roughness: 0.4, metalness: 0.6 });
    const socle = new THREE.Mesh(geometrySocle, materialSocle);
    socle.position.set(0, 0.025, 1.4); 
    socle.receiveShadow = true;
    socle.castShadow = true;
    scene.add(socle);

    const neonColor = 0x00ffcc;
    const geometryBordLongue = new THREE.BoxGeometry(4.6, 0.06, 0.06);
    const geometryBordCourte = new THREE.BoxGeometry(0.06, 0.06, 3.6);
    const materialNeon = new THREE.MeshStandardMaterial({ color: neonColor, emissive: neonColor, emissiveIntensity: 1.2 });

    const bordBack = new THREE.Mesh(geometryBordLongue, materialNeon); bordBack.position.set(0, 0.06, -0.4); scene.add(bordBack);
    const bordFront = new THREE.Mesh(geometryBordLongue, materialNeon); bordFront.position.set(0, 0.06, 3.2); scene.add(bordFront);
    const bordLeft = new THREE.Mesh(geometryBordCourte, materialNeon); bordLeft.position.set(-2.3, 0.06, 1.4); scene.add(bordLeft);
    const bordRight = new THREE.Mesh(geometryBordCourte, materialNeon); bordRight.position.set(2.3, 0.06, 1.4); scene.add(bordRight);
}

function genererPlateauDalles(totalDalles) {
    dalles.forEach(dalle => scene.remove(dalle));
    dalles = [];
    
    // Si 2 dalles -> 1 rangée de 2, si 4 -> 2x2, si 8 -> 2x4
    const colonnes = (totalDalles === 2) ? 2 : 4;
    const geometryDalle = new THREE.BoxGeometry(0.7, 0.1, 0.7); 
    
    for (let i = 0; i < totalDalles; i++) {
        const material = new THREE.MeshStandardMaterial({ color: COULEURS[i % COULEURS.length].normal });
        const dalle = new THREE.Mesh(geometryDalle, material);
        
        const rangee = Math.floor(i / colonnes);
        const indexDansRangee = i % colonnes;
        
        // Centrage dynamique
        const posX = (indexDansRangee - (colonnes - 1) / 2) * 0.9;
        const posZ = 1.2 + (rangee * 0.9);
        
        dalle.position.set(posX, 0.05, posZ);
        dalle.userData = { id: i, estActive: false, couleurCible: COULEURS[i % COULEURS.length].normal, emissiveCible: COULEURS[i % COULEURS.length].normal };
        scene.add(dalle);
        dalles.push(dalle);
    }
}

window.selectNbrDalles = function(nbr, event) {
    if (!event) return; // Sécurité
    nbrDallesChoisi = nbr;
    
    // Mise à jour visuelle des boutons
    const boutons = event.target.parentElement.querySelectorAll('button');
    boutons.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    genererPlateauDalles(nbrDallesChoisi);
}

function creerExplosionParticules(position, couleurHex) {
    const nbrParticules = 25;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(nbrParticules * 3);
    const vitesses = [];

    for (let i = 0; i < nbrParticules; i++) {
        positions[i * 3] = position.x;
        positions[i * 3 + 1] = position.y + 0.05;
        positions[i * 3 + 2] = position.z;

        vitesses.push({
            x: (Math.random() - 0.5) * 4,
            y: Math.random() * 3 + 2,
            z: (Math.random() - 0.5) * 4
        });
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
        color: couleurHex,
        size: 0.06,
        transparent: true,
        opacity: 1.0,
        blending: THREE.AdditiveBlending
    });

    const systeme = new THREE.Points(geometry, material);
    scene.add(systeme);

    systemesParticules.push({
        mesh: systeme,
        vitesses: vitesses,
        tempsVie: 0.6,
        tempsMax: 0.6
    });
}

function deplacerRobotVersDalle(idDalle) {
    const dalleCible = dalles[idDalle];
    if (!dalleCible || !robot) return;

    positionCibleRobot.set(dalleCible.position.x, 0.05, dalleCible.position.z);
    cibleRegardRobot.set(dalleCible.position.x, 0.05, dalleCible.position.z);
    robot.lookAt(cibleRegardRobot);

    changerAnimation('Jump', true);

    setTimeout(() => {
        dalleCible.scale.y = 0.4; 
        intensiteSecousse = 0.05; 
        creerExplosionParticules(dalleCible.position, COULEURS[idDalle].brillant);
    }, 180); 
}

// --- ENGINE DU JEU ---
window.demarrerJeu = function(vitesseChoisie) {
    niveauActuel = vitesseChoisie;
    vies = 3;
    score = 0;
    comboCount = 0;
    sequence = [];
    
    document.getElementById('score-txt').innerText = "0000";
    document.getElementById('combo-tag').style.display = "none";
    
    if (niveauActuel === 1) vitesseFlash = 700;   
    if (niveauActuel === 2) vitesseFlash = 450;   
    if (niveauActuel === 3) vitesseFlash = 300;   
    if (niveauActuel === 4) vitesseFlash = 160;   

    document.getElementById('menu-ui').style.display = "none";
    mettreAjourAffichageVies();
    
    positionCibleRobot.set(0, 0.05, 0.2);
    cibleRegardRobot.set(0, 0.5, 2);
    if(robot) robot.lookAt(cibleRegardRobot);
    
    changerAnimation('Idle');
    ajouterEtapeSequence();
}

function mettreAjourAffichageVies() {
    let coeurs = "";
    for (let i = 0; i < vies; i++) {
        coeurs += "❤️ ";
    }
    if (vies === 0) coeurs = "💀 GAME OVER";
    document.getElementById('vies-container').innerText = "LIVES: " + coeurs;
}

function ajouterEtapeSequence() {
    sequence.push(Math.floor(Math.random() * nbrDallesChoisi));
    jouerSequence();
}

function jouerSequence() {
    etapeJeu = "MEMORISATION";
    document.getElementById('status').innerText = "MEMORIZING SEQUENCE...";
    indexLumineux = 0;
    
    positionCibleRobot.set(0, 0.05, 0.2);
    cibleRegardRobot.set(0, 0.5, 2);
    changerAnimation('Idle');

    allumerProchaineDalle();
}

function allumerProchaineDalle() {
    if (indexLumineux >= sequence.length) {
        etapeJeu = "JOUEUR";
        sequenceJoueur = [];
        tempsDernierClic = clock.getElapsedTime();
        document.getElementById('status').innerText = "YOUR TURN! REPEAT THE PATTERN";
        return;
    }

    let idDalle = sequence[indexLumineux];
    
    if (robot && dalles[idDalle]) {
        cibleRegardRobot.set(dalles[idDalle].position.x, 0.5, dalles[idDalle].position.z);
    }

    flasherDalle(idDalle, vitesseFlash, () => {
        indexLumineux++;
        setTimeout(allumerProchaineDalle, vitesseFlash * 0.4); 
    });
}

// --- AMÉLIORATION : FLASH INTENSIFIÉ CYBERPUNK ---
function flasherDalle(id, duree, callback) {
    const dalle = dalles[id];
    if (!dalle) return;

    // On déclenche l'animation pour une durée définie
    dalle.userData.estActive = true; 
    dalle.userData.tempsAnimation = 0.5; // Durée de l'effet visuel en secondes
    
    dalle.userData.couleurCible = COULEURS[id].brillant;
    dalle.userData.emissiveCible = COULEURS[id].brillant;

    setTimeout(() => {
        dalle.userData.estActive = false;
        dalle.userData.couleurCible = COULEURS[id].normal;
        dalle.userData.emissiveCible = COULEURS[id].normal;
        if (callback) callback();
    }, duree);
}

function onDocumentMouseDown(event) {
    if (etapeJeu !== "JOUEUR") return;

    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);

    const intersects = raycaster.intersectObjects(dalles);

    if (intersects.length > 0) {
        const idDalle = intersects[0].object.userData.id;
        
        deplacerRobotVersDalle(idDalle);
        flasherDalle(idDalle, 200);
        sequenceJoueur.push(idDalle);
        verifierChoixJoueur();
    }
}

function verifierChoixJoueur() {
    const indexActuel = sequenceJoueur.length - 1;
    const tempsActuel = clock.getElapsedTime();
    const delaiReponse = tempsActuel - tempsDernierClic;
    tempsDernierClic = tempsActuel;

    // --- CAS 1 : ERREUR DU JOUEUR ---
    if (sequenceJoueur[indexActuel] !== sequence[indexActuel]) {
        vies--;
        comboCount = 0; 
        document.getElementById('combo-tag').style.display = "none";
        mettreAjourAffichageVies();
        
        intensiteSecousse = 0.25;
        if (typeof changerAnimation === 'function') changerAnimation('Jump', true); 

        // PERDU : GAME OVER
        if (vies <= 0) {
            etapeJeu = "PERDU";
            document.getElementById('status').innerText = "HACK FAILED! CORE ACCESS DENIED.";
            
            // Sauvegarde du High Score dans le localStorage
            if (score > highscore) {
                highscore = score;
                localStorage.setItem('cyber_highscore', highscore);
                document.getElementById('highscore-txt').innerText = String(highscore).padStart(4, '0');
            }

            // Déclenchement de la fenêtre modale
            setTimeout(() => {
                const modal = document.getElementById('modalFin');
                const scoreSpan = document.getElementById('scoreFinal');
                
                if (scoreSpan) scoreSpan.innerText = String(score).padStart(4, '0');
                if (modal) {
                    modal.style.display = 'block';
                    console.log("Modale affichée avec succès !");
                } else {
                    console.error("Erreur : Impossible de trouver l'élément #modalFin dans le HTML.");
                }
            }, 800);
        } 
        // ENCORE DES VIES : REESSAYER
        else {
            etapeJeu = "ATTENTE";
            document.getElementById('status').innerText = "BREACH DETECTED! RETRYING PATTERN...";
            setTimeout(() => {
                positionCibleRobot.set(0, 0.05, 0.2);
                cibleRegardRobot.set(0, 0.5, 2);
                if (robot) robot.lookAt(cibleRegardRobot);
                if (typeof changerAnimation === 'function') changerAnimation('Idle');
                jouerSequence(); 
            }, 1200);
        }
        return;
    }

    // --- CAS 2 : BONNE DALLE CLICKÉE ---
    comboCount++;
    let multiplicateur = comboCount > 8 ? 3 : (comboCount > 4 ? 2 : 1);
    let pointsGagnes = (10 * multiplicateur) + (delaiReponse < 0.8 ? 5 : 0);
    
    score += pointsGagnes;
    document.getElementById('score-txt').innerText = String(score).padStart(4, '0');

    // Mettre à jour aussi le High Score en direct si on le bat pendant la partie
    if (score > highscore) {
        highscore = score;
        localStorage.setItem('cyber_highscore', highscore);
        document.getElementById('highscore-txt').innerText = String(highscore).padStart(4, '0');
    }

    // --- CAS 3 : SÉQUENCE COMPLÈTE RÉUSSIE ---
    if (sequenceJoueur.length === sequence.length) {
        etapeJeu = "ATTENTE";
        document.getElementById('status').innerText = "SEQUENCE CLEARED!";
        setTimeout(() => {
            if (typeof changerAnimation === 'function') changerAnimation('Idle');
            setTimeout(ajouterEtapeSequence, 500);
        }, 350);
    }
}


// --- UTILITIES ET LOADERS ---
function loadAnimation(loader, path, name) {
    loader.load(path, function (anim) {
        if (anim.animations && anim.animations.length > 0) {
            const clip = anim.animations[0];
            clip.name = name; 
            actions[name] = mixer.clipAction(clip);
        }
    });
}

function changerAnimation(name, forceReset = false) {
    if (!actions[name]) return;
    if (activeAction && activeAction !== actions[name]) activeAction.fadeOut(0.2);
    
    activeAction = actions[name];
    if (forceReset) activeAction.reset();
    activeAction.fadeIn(0.2).play();
}

function creerEtoiles() {
    const starsGeometry = new THREE.BufferGeometry();
    const starsCount = 1000;
    const starsPositions = new Float32Array(starsCount * 3);
    for (let i = 0; i < starsCount * 3; i++) {
        starsPositions[i] = (Math.random() - 0.5) * 60; 
    }
    starsGeometry.setAttribute('position', new THREE.BufferAttribute(starsPositions, 3));
    const starsMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.08, transparent: true, opacity: 0.9 });
    const starField = new THREE.Points(starsGeometry, starsMaterial);
    scene.add(starField);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// --- BOUCLE D'ANIMATION ET RENDU FRAME ---
function animate() {
    requestAnimationFrame(animate);
    const dt = clock.getDelta();
    const tempsTotal = clock.getElapsedTime(); // Obligatoire pour calculer l'oscillation

    if (mixer) mixer.update(dt);

    // 1. Mouvement de bascule fluide des dalles
    const tempsOscillation = tempsTotal * 10; 
    
    dalles.forEach(dalle => {
    // 1. Gestion de l'échelle (pour l'effet de clic)
    dalle.scale.y = THREE.MathUtils.lerp(dalle.scale.y, 1.0, 0.1);

    // 2. LOGIQUE DE BASCULE :
    // On définit une cible de rotation basée sur l'activation
    // Si active, on oscille, sinon on revient à 0
    let rotationCible = dalle.userData.estActive ? Math.sin(tempsOscillation * 2) * 0.2 : 0;
    
    // On applique la rotation cible
    dalle.rotation.x = rotationCible; 

    // 3. Éclat lumineux
    if (dalle.userData.estActive) {
        dalle.material.emissiveIntensity = 3.0 + Math.sin(tempsOscillation * 5) * 2.0;
    } else {
        dalle.material.emissiveIntensity = THREE.MathUtils.lerp(dalle.material.emissiveIntensity, 0.1, 0.1);
    }
    
    // 4. Interpolation couleur
    dalle.material.color.lerp(new THREE.Color(dalle.userData.couleurCible), 10 * dt);
    dalle.material.emissive.lerp(new THREE.Color(dalle.userData.emissiveCible), 10 * dt);
});

    // 2. Mouvement du Robot
    if (robot) {
        robot.position.lerp(positionCibleRobot, VITESSE_DEPLACEMENT_ROBOT * dt);
        lookTargetSmooth.lerp(cibleRegardRobot, 10 * dt);
        robot.lookAt(lookTargetSmooth.x, robot.position.y, lookTargetSmooth.z);
    }

    // 3. Animation des Spots
    let estEnTrainDeDanser = (activeAction === actions['Dance']);
    let vitesseBalayage = estEnTrainDeDanser ? 12.0 : 2.5; 
    let amplitudeBalayage = estEnTrainDeDanser ? 3.0 : 2.2;  

    if (targetSpot1 && targetSpot2) {
        targetSpot1.position.x = Math.sin(tempsTotal * vitesseBalayage) * amplitudeBalayage;
        targetSpot2.position.x = Math.sin(tempsTotal * vitesseBalayage + Math.PI) * amplitudeBalayage;
    }

    // 4. Secousse de la caméra
    if (intensiteSecousse > 0.005) {
        camera.position.x = positionInitialeCamera.x + (Math.random() - 0.5) * intensiteSecousse;
        camera.position.y = positionInitialeCamera.y + (Math.random() - 0.5) * intensiteSecousse;
        camera.position.z = positionInitialeCamera.z + (Math.random() - 0.5) * intensiteSecousse;
        intensiteSecousse *= 0.9; 
    } else {
        camera.position.copy(positionInitialeCamera);
    }

    // 5. Mise à jour des particules
    for (let i = systemesParticules.length - 1; i >= 0; i--) {
        const p = systemesParticules[i];
        p.tempsVie -= dt;
        if (p.tempsVie <= 0) {
            scene.remove(p.mesh);
            p.mesh.geometry.dispose();
            p.mesh.material.dispose();
            systemesParticules.splice(i, 1);
        } else {
            const positions = p.mesh.geometry.attributes.position.array;
            for (let j = 0; j < p.vitesses.length; j++) {
                positions[j * 3] += p.vitesses[j].x * dt;
                p.vitesses[j].y -= 9.81 * dt; 
                positions[j * 3 + 1] += p.vitesses[j].y * dt;
                positions[j * 3 + 2] += p.vitesses[j].z * dt;
            }
            p.mesh.geometry.attributes.position.needsUpdate = true;
            p.mesh.material.opacity = p.tempsVie / p.tempsMax;
        }
    }

    controls.update();
    renderer.render(scene, camera);
}

window.changerAvatar = function(nom, event) {
    nomAvatarActuel = nom;
    
    // Mise à jour visuelle des boutons
    const boutons = event.target.parentElement.querySelectorAll('button');
    boutons.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    // Appel du chargement
    chargerRobot(nom);
}

function chargerRobot(nom) {
    const loader = new FBXLoader();
    // On traduit le nom interne (ex: 'xbot') vers le préfixe réel des fichiers
    // (ex: 'X Bot') pour que ça corresponde exactement aux noms dans assets/
    const fichier = NOMS_FICHIERS_AVATAR[nom] || nom;

    loader.load(`assets/${fichier}.fbx`, function (character) {
        if (robot) scene.remove(robot);
        robot = character; 
        robot.scale.setScalar(0.01);
        robot.position.copy(positionCibleRobot); 
        scene.add(robot);

        mixer = new THREE.AnimationMixer(robot);
        
        loadAnimation(loader, `assets/Idle ${fichier}.fbx`, 'Idle');
        loadAnimation(loader, `assets/Belly Dance ${fichier}.fbx`, 'Dance');
        loadAnimation(loader, `assets/Jumping ${fichier}.fbx`, 'Jump');
        
        setTimeout(() => { changerAnimation('Idle'); }, 500);
    }, undefined, function (error) {
        console.error("Erreur de chargement :", error);
    });
}

// --- GESTION DU THÈME VISUEL ---
window.changerFond = function(mode, event) {
    if (!event) return;
    const boutons = event.target.parentElement.querySelectorAll('button');
    boutons.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    const isDark = (mode === 'dark');
    const color = isDark ? 0x020205 : 0xffd1dc;
    
    scene.background = new THREE.Color(color);
    scene.fog.color = new THREE.Color(color);
    hemiLight.intensity = isDark ? 1.2 : 0.6;
    document.body.style.backgroundColor = isDark ? '#020205' : '#f6a0b4';
};

// --- GESTION DE LA FIN DE PARTIE & SAUVEGARDE ---

function declencherGameOver(scoreFinal) {
    // 1. Mettre à jour le texte du score dans la modale
    document.getElementById('scoreFinal').innerText = scoreFinal;

    // 2. Rendre la modale visible
    const modal = document.getElementById('modalFin');
    if (modal) {
        modal.style.display = 'block';
    }
}

// 2. Appelé par le bouton "Enregistrer" du HTML (onclick="validerEtFermer()")
// Attacher la fonction au window pour que onclick="validerEtFermer()" dans index.html fonctionne
window.validerEtFermer = async function() {
    const pseudoInput = document.getElementById('pseudoInput');
    const pseudo = pseudoInput.value.trim() || 'Joueur';
    const score = parseInt(document.getElementById('scoreFinal').innerText, 10);

    // 1. Cacher la modale
    document.getElementById('modalFin').style.display = 'none';

    // 2. Envoyer au serveur Node.js / SQLite
    try {
        const response = await fetch('http://localhost:3000/save-score', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pseudo, score })
        });

        if (response.ok) {
            console.log('Score enregistré avec succès !');
            // Réinitialiser le champ texte
            pseudoInput.value = '';
            // Rafraîchir le classement dans le menu si la fonction existe
            if (typeof window.chargerLeaderboard === 'function') {
                window.chargerLeaderboard();
            }
        }
    } catch (error) {
        console.error('Erreur de connexion au serveur :', error);
    }
};
// 3. Envoi de la requête POST vers l'API Node.js / SQLite
async function sauvegarderScore(pseudo, score) {
    try {
        const response = await fetch('http://localhost:3000/save-score', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pseudo: pseudo, score: score })
        });

        if (response.ok) {
            console.log('Score enregistré avec succès !');
        } else {
            console.warn('Erreur serveur lors de la sauvegarde.');
        }
    } catch (error) {
        console.error('Erreur de connexion au serveur :', error);
    }
}

window.chargerLeaderboard = async function() {
    const statusEl = document.getElementById('status-leaderboard') || document.querySelector('#menu-ui p');
    
    try {
        const response = await fetch('http://localhost:3000/leaderboard');
        if (!response.ok) throw new Error("Erreur réseau");
        
        const data = await response.json();
        
        if (data.length === 0) {
            statusEl.innerHTML = "<small style='color:#aaa;'>Aucun score enregistré</small>";
            return;
        }

        // Construction du HTML pour afficher les 5 meilleurs scores
        let html = "<ol style='padding-left:20px; text-align:left; display:inline-block; margin:5px 0;'>";
        data.forEach(item => {
            html += `<li><strong>${item.pseudo}</strong> : ${String(item.score).padStart(4, '0')}</li>`;
        });
        html += "</ol>";

        statusEl.innerHTML = html;

    } catch (error) {
        console.error("Erreur leaderboard :", error);
        // C'est ce bloc qui déclenche le message rouge !
        if (statusEl) statusEl.innerHTML = "<small style='color:#ff0055;'>Serveur hors-ligne</small>";
    }
};

// Charger automatiquement le classement au démarrage
window.addEventListener('DOMContentLoaded', () => {
    window.chargerLeaderboard();
});

// Charger le classement au démarrage
window.addEventListener('DOMContentLoaded', window.chargerLeaderboard);

window.validerEtFermer = async function() {
    const pseudoInput = document.getElementById('pseudoInput');
    const pseudo = pseudoInput.value.trim() || 'Anonyme';
    const scoreText = document.getElementById('scoreFinal').innerText;
    const scoreVal = parseInt(scoreText, 10) || 0;

    // 1. Masquer la fenêtre
    document.getElementById('modalFin').style.display = 'none';

    // 2. Réafficher le menu du jeu
    document.getElementById('menu-ui').style.display = 'block';
    document.getElementById('status').innerText = 'Configure security parameters...';

    // 3. Envoyer le score au serveur SQLite
    try {
        await fetch('http://localhost:3000/save-score', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pseudo: pseudo, score: scoreVal })
        });
        
        pseudoInput.value = ''; // Réinitialiser le champ texte
        
        // Rafraîchir le tableau des scores si la fonction existe
        if (typeof window.chargerLeaderboard === 'function') {
            window.chargerLeaderboard();
        }
    } catch (err) {
        console.error("Erreur de sauvegarde :", err);
    }
};