import React, { useEffect, useRef, useState } from 'react';
import {
  GestureResponderEvent,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ExpoWebGLRenderingContext, GLView } from 'expo-gl';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Accelerometer, Gyroscope } from 'expo-sensors';
import * as THREE from 'three';
import { isMascotSleepingHour, PAWFECT_THEME, PetSpecies } from '@pawfect/shared';
import { PetIconName, PetVectorIcon } from './PetBrandIcons';

export type Spa3DBathTool = 'SPONGE' | 'RINSE' | 'DRYER';

interface Pet3DInteractiveStageProps {
  petName: string;
  species: PetSpecies;
  breed?: string;
  equippedFrameCode?: string | null;
  mode?: 'ROOM' | 'SPA_BATH';
  height?: number;
  onSwipeSwitchPet?: (direction: 'NEXT' | 'PREV') => void;
}

interface FloatingParticle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface ThrownProjectile3D {
  mesh: THREE.Group;
  kind: 'BONE' | 'SALMON' | 'YARN';
  progress: number;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
}

export function Pet3DInteractiveStage({
  petName,
  species,
  breed = '',
  equippedFrameCode = null,
  mode = 'ROOM',
  height = 330,
  onSwipeSwitchPet,
}: Pet3DInteractiveStageProps) {
  const [moodScore, setMoodScore] = useState<number>(92);
  const [statusCaption, setStatusCaption] = useState<string>(
    mode === 'SPA_BATH'
      ? `Chà ngón tay lên người ${petName} để tạo bọt xà phòng 3D!`
      : `Vuốt xoay 360° • Xoa đầu • Nhấn giữ gãi bụng • Lắc máy gọi ${petName}`,
  );
  const [activeBathTool, setActiveBathTool] = useState<Spa3DBathTool>('SPONGE');
  const [foamLevel, setFoamLevel] = useState<number>(mode === 'SPA_BATH' ? 35 : 0);
  const [glKey, setGlKey] = useState<number>(0);

  // Shared mutable simulation state accessed at 60fps by Three.js loop
  const simRef = useRef({
    targetYaw: 0.18,
    currentYaw: 0.18,
    targetZoom: 3.55,
    currentZoom: 3.55,
    gyroTiltX: 0,
    gyroTiltY: 0,
    excitementTimer: 0,
    headPatTimer: 0,
    highFiveTimer: 0,
    chewingTimer: 0,
    shakeRushTimer: 0,
    isBellyRubbing: false,
    bathTool: 'SPONGE' as Spa3DBathTool,
    dryerSparkleTimer: 0,
    pendingProjectile: null as 'BONE' | 'SALMON' | 'YARN' | null,
    pendingFoamBurst: 0,
    pendingRinseClear: false,
    pendingHeartBurst: 0,
  });

  // Rebuild 3D character cleanly when pet species, accessory frame, or mode changes
  useEffect(() => {
    setGlKey((k) => k + 1);
    setStatusCaption(
      mode === 'SPA_BATH'
        ? `Chà bông tắm tạo bọt 3D trắng xóa cho ${petName}!`
        : `${petName} đang vẫy đuôi chào! Thử nghiêng máy hoặc búng bánh thưởng nhé`,
    );
  }, [species, equippedFrameCode, mode, petName]);

  useEffect(() => {
    simRef.current.bathTool = activeBathTool;
  }, [activeBathTool]);

  // --------------------------------------------------------------------------
  // 1 & 2. CẢM BIẾN CON QUAY HỒI CHUYỂN (GYROSCOPE) & LẮC MÁY (ACCELEROMETER)
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let gyroSub: { remove: () => void } | null = null;
    let accelSub: { remove: () => void } | null = null;
    let lastShakeMs = 0;

    Gyroscope.isAvailableAsync()
      .then((ok) => {
        if (!ok) return;
        Gyroscope.setUpdateInterval(55);
        gyroSub = Gyroscope.addListener((data) => {
          simRef.current.gyroTiltY = THREE.MathUtils.clamp(
            simRef.current.gyroTiltY * 0.82 + data.y * 0.22,
            -0.48,
            0.48,
          );
          simRef.current.gyroTiltX = THREE.MathUtils.clamp(
            simRef.current.gyroTiltX * 0.82 + data.x * 0.18,
            -0.35,
            0.35,
          );
        });
      })
      .catch(() => undefined);

    Accelerometer.isAvailableAsync()
      .then((ok) => {
        if (!ok) return;
        Accelerometer.setUpdateInterval(90);
        accelSub = Accelerometer.addListener(({ x, y, z }) => {
          const gForce = Math.sqrt(x * x + y * y + z * z);
          const now = Date.now();
          if (gForce > 2.15 && now - lastShakeMs > 1800) {
            lastShakeMs = now;
            simRef.current.shakeRushTimer = 2.6;
            simRef.current.excitementTimer = 2.8;
            simRef.current.pendingHeartBurst += 4;
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
              () => undefined,
            );
            setStatusCaption(`Lắc hộp hạt! ${petName} dựng tai chạy sát lại xin ăn kìa!`);
          }
        });
      })
      .catch(() => undefined);

    return () => {
      gyroSub?.remove();
      accelSub?.remove();
    };
  }, [petName]);

  // --------------------------------------------------------------------------
  // PURR HAPTIC ENGINE (RUNG NHỊP TIẾNG MÈO GỪ KHI NHẤN GIỮ GÃI BỤNG)
  // --------------------------------------------------------------------------
  const purrIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const longPressTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function startBellyRubPurr() {
    simRef.current.isBellyRubbing = true;
    simRef.current.pendingHeartBurst += 3;
    setMoodScore((m) => Math.min(100, m + 2));
    setStatusCaption(`${petName} đang lật ngửa phơi bụng hồng & gừ gừ êm ái trong tay bạn...`);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => undefined);
    if (purrIntervalRef.current) clearInterval(purrIntervalRef.current);
    purrIntervalRef.current = setInterval(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
      simRef.current.pendingHeartBurst += 1;
    }, 220);
  }

  function stopBellyRubPurr() {
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
      longPressTimeoutRef.current = null;
    }
    if (purrIntervalRef.current) {
      clearInterval(purrIntervalRef.current);
      purrIntervalRef.current = null;
    }
    if (simRef.current.isBellyRubbing) {
      simRef.current.isBellyRubbing = false;
    }
  }

  useEffect(() => () => stopBellyRubPurr(), []);

  // --------------------------------------------------------------------------
  // 3, 4 & 5. BỘ NHẬN DIỆN CỬ CHỈ ĐA ĐIỂM (XOAY 360, PINCH ZOOM, XOA ĐẦU, HIGH-FIVE, CHÀ BỌT)
  // --------------------------------------------------------------------------
  const gestureMetaRef = useRef({
    lastX: 0,
    lastY: 0,
    startX: 0,
    startY: 0,
    movedDist: 0,
    initialPinchDist: 0,
    initialZoom: 3.55,
    lastTapMs: 0,
    scrubThrottleMs: 0,
  });

  function calcTouchDistance(evt: GestureResponderEvent): number {
    const touches = evt.nativeEvent.touches;
    if (!touches || touches.length < 2) return 0;
    const dx = touches[0].pageX - touches[1].pageX;
    const dy = touches[0].pageY - touches[1].pageY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const { locationX, locationY, touches } = evt.nativeEvent;
        gestureMetaRef.current.startX = locationX;
        gestureMetaRef.current.startY = locationY;
        gestureMetaRef.current.lastX = locationX;
        gestureMetaRef.current.lastY = locationY;
        gestureMetaRef.current.movedDist = 0;

        if (touches && touches.length >= 2) {
          gestureMetaRef.current.initialPinchDist = calcTouchDistance(evt);
          gestureMetaRef.current.initialZoom = simRef.current.targetZoom;
          return;
        }

        // Đặt hẹn giờ Long-Press gãi bụng (430ms nếu giữ yên ngón tay ở vùng thân/bụng)
        if (mode === 'ROOM') {
          longPressTimeoutRef.current = setTimeout(() => {
            if (gestureMetaRef.current.movedDist < 16) {
              startBellyRubPurr();
            }
          }, 430);
        }
      },
      onPanResponderMove: (evt) => {
        const { locationX, locationY, touches } = evt.nativeEvent;

        // Pinch-to-Zoom 2 ngón tay
        if (touches && touches.length >= 2) {
          stopBellyRubPurr();
          const dist = calcTouchDistance(evt);
          if (gestureMetaRef.current.initialPinchDist > 10 && dist > 10) {
            const scale = gestureMetaRef.current.initialPinchDist / dist;
            simRef.current.targetZoom = THREE.MathUtils.clamp(
              gestureMetaRef.current.initialZoom * scale,
              2.45,
              4.65,
            );
          }
          return;
        }

        const dx = locationX - gestureMetaRef.current.lastX;
        const dy = locationY - gestureMetaRef.current.lastY;
        gestureMetaRef.current.lastX = locationX;
        gestureMetaRef.current.lastY = locationY;
        gestureMetaRef.current.movedDist += Math.hypot(dx, dy);

        if (gestureMetaRef.current.movedDist > 16 && longPressTimeoutRef.current) {
          clearTimeout(longPressTimeoutRef.current);
          longPressTimeoutRef.current = null;
        }

        // Chế độ Phòng Tắm Spa 3D: Chà bông tắm sinh bọt 3D trắng xóa!
        if (mode === 'SPA_BATH' && simRef.current.bathTool === 'SPONGE') {
          simRef.current.targetYaw += dx * 0.006;
          const now = Date.now();
          if (now - gestureMetaRef.current.scrubThrottleMs > 95) {
            gestureMetaRef.current.scrubThrottleMs = now;
            simRef.current.pendingFoamBurst += 2;
            setFoamLevel((lvl) => Math.min(100, lvl + 4));
            Haptics.selectionAsync().catch(() => undefined);
          }
          return;
        }

        // Nếu vuốt ở vùng 40% trên cùng qua lại nhanh -> Xoa đầu!
        if (locationY < height * 0.42 && Math.abs(dx) > 4 && Math.abs(dy) < 14) {
          simRef.current.headPatTimer = 1.1;
          if (Math.random() < 0.16) {
            simRef.current.pendingHeartBurst += 1;
            Haptics.selectionAsync().catch(() => undefined);
          }
        }

        // Xoay bàn xoay 360 độ mượt mà
        simRef.current.targetYaw += dx * 0.014;
      },
      onPanResponderRelease: (evt) => {
        const wasBellyRubbing = simRef.current.isBellyRubbing;
        stopBellyRubPurr();
        if (wasBellyRubbing) {
          setStatusCaption(`${petName} khoan khoái vẫy đuôi cảm ơn bạn vừa gãi bụng!`);
          return;
        }

        const totalDx = evt.nativeEvent.locationX - gestureMetaRef.current.startX;

        // Tap / Double-Tap Detection
        if (gestureMetaRef.current.movedDist < 14) {
          const now = Date.now();
          if (now - gestureMetaRef.current.lastTapMs < 300) {
            // DOUBLE-TAP: Đập chân High-Five lên màn hình!
            simRef.current.highFiveTimer = 1.65;
            simRef.current.excitementTimer = 2.0;
            simRef.current.pendingHeartBurst += 5;
            setMoodScore((m) => Math.min(100, m + 3));
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
            setStatusCaption(`High-Five! ${petName} chồm lên đập đệm chân hồng chào bạn!`);
            gestureMetaRef.current.lastTapMs = 0;
          } else {
            // SINGLE TAP: Xoa đầu khen ngoan
            gestureMetaRef.current.lastTapMs = now;
            simRef.current.headPatTimer = 1.25;
            simRef.current.pendingHeartBurst += 2;
            setMoodScore((m) => Math.min(100, m + 1));
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
            setStatusCaption(`${petName} tít mắt hưởng thụ cái xoa đầu ấm áp!`);
          }
        } else if (simRef.current.headPatTimer > 0.5) {
          setStatusCaption(`${petName} cụp tai dễ chịu khi được bạn vuốt đầu!`);
        } else if (onSwipeSwitchPet && Math.abs(totalDx) > 165) {
          // Vuốt thật dài qua rìa sân khấu để đổi bé thú cưng tiếp theo
          // (vẫn ưu tiên xoay 360 cho cử chỉ vuốt vừa phải)
        }
      },
      onPanResponderTerminate: () => stopBellyRubPurr(),
    }),
  ).current;

  // --------------------------------------------------------------------------
  // BÚNG BÁNH THƯỞNG / CÁ HỒI / BÓNG LEN 3D VÀO SÂN KHẤU
  // --------------------------------------------------------------------------
  function fling3DTreatOrToy(kind: 'BONE' | 'SALMON' | 'YARN') {
    simRef.current.pendingProjectile = kind;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
    const labelMap = {
      BONE: 'bánh quy xương bơ',
      SALMON: 'miếng cá hồi tươi',
      YARN: 'cuộn bóng len nảy',
    };
    setStatusCaption(`Vèo! Đã búng ${labelMap[kind]} 3D cho ${petName} nhảy lên đớp!`);
    setMoodScore((m) => Math.min(100, m + 4));
  }

  // --------------------------------------------------------------------------
  // CHẾ ĐỘ BỒN TẮM SPA 3D: CHÀ BỌT / XẢ VÒI SEN / SẤY SAO LẤP LÁNH
  // --------------------------------------------------------------------------
  function selectBathAction(tool: Spa3DBathTool) {
    setActiveBathTool(tool);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    if (tool === 'RINSE') {
      simRef.current.pendingRinseClear = true;
      setFoamLevel(0);
      setStatusCaption(`Ào ào! Nước ấm vòi sen đã tráng sạch bọt xà phòng cho ${petName}!`);
    } else if (tool === 'DRYER') {
      simRef.current.dryerSparkleTimer = 3.2;
      simRef.current.excitementTimer = 2.5;
      simRef.current.pendingHeartBurst += 4;
      setStatusCaption(`Vù vù! Sấy gió ấm làm bộ lông ${petName} bung xù lấp lánh!`);
    } else {
      setStatusCaption(`Chà ngón tay lên người ${petName} để tạo bọt tắm thảo dược 3D!`);
    }
  }

  // --------------------------------------------------------------------------
  // THREE.JS WEBGL 3D CLAYMORPHISM SCENE & SCULPTURE BUILDER
  // --------------------------------------------------------------------------
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [glKey]);

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    const { drawingBufferWidth: width, drawingBufferHeight: bufHeight } = gl;

    const scene = new THREE.Scene();
    const sleepingNight = mode === 'ROOM' && isMascotSleepingHour(new Date().getHours());

    const camera = new THREE.PerspectiveCamera(42, width / Math.max(1, bufHeight), 0.1, 100);
    camera.position.set(0, 0.72, simRef.current.currentZoom);
    camera.lookAt(0, 0.25, 0);

    const renderer = new THREE.WebGLRenderer({
      context: gl,
      canvas: {
        width,
        height: bufHeight,
        style: {},
        addEventListener: () => {},
        removeEventListener: () => {},
        clientHeight: bufHeight,
        clientWidth: width,
      } as unknown as HTMLCanvasElement,
      antialias: true,
      alpha: true,
    });
    renderer.setSize(width, bufHeight, false);
    renderer.setClearColor(0x000000, 0);

    // Ánh sáng Studio 3 điểm tôn chất liệu Đất Sét Mềm (Soft Vinyl / Claymorphism)
    const ambient = new THREE.AmbientLight(sleepingNight ? 0xd9d2ff : 0xfff7ee, sleepingNight ? 0.85 : 1.12);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff1e0, sleepingNight ? 0.85 : 1.38);
    keyLight.position.set(2.8, 4.4, 3.6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x88e8dc, 0.75);
    rimLight.position.set(-3.2, 2.4, -2.6);
    scene.add(rimLight);

    const warmBounce = new THREE.PointLight(0xffb5a7, 0.65, 8);
    warmBounce.position.set(0, -1.2, 2.2);
    scene.add(warmBounce);

    // Helper tạo vật liệu đất sét mịn
    const clayMat = (hex: number, roughness = 0.44, metalness = 0.03) =>
      new THREE.MeshStandardMaterial({ color: hex, roughness, metalness });

    // Bục Sân Khấu Tròn Pastel 2 Tầng
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const basePedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.22, 1.32, 0.18, 40),
      clayMat(mode === 'SPA_BATH' ? 0xd8f5f0 : 0xffe6de, 0.5),
    );
    basePedestal.position.y = -0.78;
    stageGroup.add(basePedestal);

    const topMatRing = new THREE.Mesh(
      new THREE.CylinderGeometry(1.06, 1.1, 0.07, 40),
      clayMat(0xfffaf3, 0.38),
    );
    topMatRing.position.y = -0.67;
    stageGroup.add(topMatRing);

    // Bóng đổ tiếp xúc mềm dưới chân bé
    const contactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.68, 32),
      new THREE.MeshBasicMaterial({ color: 0xd9beaa, transparent: true, opacity: 0.42 }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -0.632;
    stageGroup.add(contactShadow);

    // Nếu là chế độ Bồn Tắm Spa 3D -> Dựng Bồn Tắm Pastel Mint + Vịt Vàng 3D!
    const bathFoamBubbles: THREE.Mesh[] = [];
    let rubberDuckGroup: THREE.Group | null = null;

    if (mode === 'SPA_BATH') {
      const tubOuter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.76, 0.54, 32),
        clayMat(0x6fd1c6, 0.32),
      );
      tubOuter.position.y = -0.38;
      stageGroup.add(tubOuter);

      const tubRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.94, 0.075, 16, 40),
        clayMat(0xffffff, 0.28),
      );
      tubRim.rotation.x = Math.PI / 2;
      tubRim.position.y = -0.11;
      stageGroup.add(tubRim);

      const waterSurface = new THREE.Mesh(
        new THREE.CircleGeometry(0.88, 32),
        new THREE.MeshStandardMaterial({
          color: 0xbff5ef,
          roughness: 0.18,
          transparent: true,
          opacity: 0.88,
        }),
      );
      waterSurface.rotation.x = -Math.PI / 2;
      waterSurface.position.y = -0.13;
      stageGroup.add(waterSurface);

      // Vịt vàng 3D nổi bồng bềnh trên thành bồn tắm
      rubberDuckGroup = new THREE.Group();
      const duckBody = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 18), clayMat(0xffd24c, 0.3));
      duckBody.scale.set(1.15, 0.88, 1);
      const duckHead = new THREE.Mesh(new THREE.SphereGeometry(0.09, 18, 18), clayMat(0xffd24c, 0.3));
      duckHead.position.set(0.07, 0.12, 0);
      const duckBeak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 12), clayMat(0xff7b54, 0.35));
      duckBeak.rotation.z = -Math.PI / 2;
      duckBeak.position.set(0.16, 0.11, 0);
      rubberDuckGroup.add(duckBody, duckHead, duckBeak);
      rubberDuckGroup.position.set(0.62, -0.04, 0.36);
      stageGroup.add(rubberDuckGroup);
    }

    // ------------------------------------------------------------------------
    // ĐIÊU KHẮC NHÂN VẬT THÚ CƯNG 3D KAWAII CLAY (CÚN POODLE / CORGI vs MÈO ANH)
    // ------------------------------------------------------------------------
    const isCat = species === PetSpecies.CAT;
    const isCorgi = !isCat && breed.toLowerCase().includes('corgi');

    const primaryFurHex = isCat ? 0xd9e0ec : isCorgi ? 0xf2a65a : 0xf2c69d;
    const creamFurHex = 0xfff8f0;
    const blushHex = 0xff8c82;
    const darkEyeHex = 0x261a15;

    const petPivot = new THREE.Group();
    petPivot.position.y = mode === 'SPA_BATH' ? -0.14 : -0.32;
    stageGroup.add(petPivot);

    const bodyGroup = new THREE.Group();
    petPivot.add(bodyGroup);

    // Thân mũm mĩm + Bụng hồng/kem phơi ra khi gãi bụng
    const torso = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 28, 28),
      clayMat(primaryFurHex),
    );
    torso.scale.set(1.02, 0.96, 0.95);
    torso.position.y = 0.08;
    bodyGroup.add(torso);

    const bellyPatch = new THREE.Mesh(
      new THREE.SphereGeometry(0.31, 24, 24),
      clayMat(isCat ? 0xffffff : 0xffdfd9),
    );
    bellyPatch.scale.set(0.88, 0.92, 0.55);
    bellyPatch.position.set(0, 0.05, 0.25);
    bodyGroup.add(bellyPatch);

    // 4 Chân mũm mĩm kèm Đệm Chân Hồng
    const makePawLimb = (x: number, y: number, z: number) => {
      const limbGroup = new THREE.Group();
      limbGroup.position.set(x, y, z);
      const paw = new THREE.Mesh(
        new THREE.SphereGeometry(0.135, 18, 18),
        clayMat(isCat || isCorgi ? creamFurHex : primaryFurHex),
      );
      paw.scale.set(0.95, 1.15, 1.1);
      const pinkBean = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 12, 12),
        clayMat(0xff9488, 0.35),
      );
      pinkBean.position.set(0, -0.04, 0.09);
      limbGroup.add(paw, pinkBean);
      bodyGroup.add(limbGroup);
      return limbGroup;
    };

    const flLeg = makePawLimb(-0.22, -0.18, 0.24);
    const frLeg = makePawLimb(0.22, -0.18, 0.24);
    const blLeg = makePawLimb(-0.25, -0.22, -0.12);
    const brLeg = makePawLimb(0.25, -0.22, -0.12);

    // Đuôi vẫy phía sau
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.04, -0.37);
    bodyGroup.add(tailGroup);
    if (isCat) {
      const catTail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.07, 0.44, 16),
        clayMat(primaryFurHex),
      );
      catTail.position.set(0, 0.18, -0.08);
      catTail.rotation.x = -0.55;
      const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 14), clayMat(creamFurHex));
      tailTip.position.set(0, 0.38, -0.19);
      tailGroup.add(catTail, tailTip);
    } else {
      const pomTail = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 18), clayMat(primaryFurHex));
      pomTail.position.set(0, 0.07, -0.06);
      tailGroup.add(pomTail);
    }

    // Đầu To Tỷ Lệ Chibi PopMart
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.56, 0.06);
    bodyGroup.add(headGroup);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.44, 32, 32), clayMat(primaryFurHex));
    skull.scale.set(1.12, 0.98, 1.02);
    headGroup.add(skull);

    // Nếu là Poodle -> Đắp chùm mây lông xoăn bồng bềnh trên đỉnh đầu!
    if (!isCat && !isCorgi) {
      const curlPositions: [number, number, number, number][] = [
        [0, 0.39, 0.06, 0.16],
        [-0.15, 0.36, 0.08, 0.14],
        [0.15, 0.36, 0.08, 0.14],
        [0, 0.35, 0.2, 0.13],
        [-0.12, 0.38, -0.06, 0.14],
        [0.12, 0.38, -0.06, 0.14],
      ];
      for (const [cx, cy, cz, cr] of curlPositions) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(cr, 16, 16), clayMat(primaryFurHex));
        puff.position.set(cx, cy, cz);
        headGroup.add(puff);
      }
    }

    // Mõm bầu bĩnh + Mũi + Lưỡi hồng vui vẻ
    const muzzle = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 20, 20),
      clayMat(creamFurHex),
    );
    muzzle.scale.set(1.25, 0.85, 0.85);
    muzzle.position.set(0, -0.07, 0.38);
    headGroup.add(muzzle);

    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(0.058, 16, 16),
      clayMat(isCat ? 0xff858d : 0x3b261d, 0.22),
    );
    nose.scale.set(1.25, 0.88, 0.9);
    nose.position.set(0, -0.02, 0.51);
    headGroup.add(nose);

    const tongue = new THREE.Mesh(
      new THREE.SphereGeometry(0.058, 14, 14),
      clayMat(0xff6f7d, 0.3),
    );
    tongue.scale.set(0.9, 1.15, 0.55);
    tongue.position.set(0, -0.14, 0.47);
    headGroup.add(tongue);

    // Đôi Mắt Đen Bóng Phản Quang Kép + Má Hồng
    const makeGlossyEye = (side: -1 | 1) => {
      const eyeWrap = new THREE.Group();
      eyeWrap.position.set(side * 0.19, 0.05, 0.41);
      const eyeball = new THREE.Mesh(
        new THREE.SphereGeometry(0.082, 20, 20),
        new THREE.MeshStandardMaterial({ color: darkEyeHex, roughness: 0.08, metalness: 0.15 }),
      );
      const catchlightBig = new THREE.Mesh(
        new THREE.SphereGeometry(0.026, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      catchlightBig.position.set(side * 0.024, 0.028, 0.068);
      const catchlightSmall = new THREE.Mesh(
        new THREE.SphereGeometry(0.013, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      catchlightSmall.position.set(-side * 0.022, -0.024, 0.072);
      eyeWrap.add(eyeball, catchlightBig, catchlightSmall);
      headGroup.add(eyeWrap);
      return eyeWrap;
    };

    const leftEye = makeGlossyEye(-1);
    const rightEye = makeGlossyEye(1);

    for (const side of [-1, 1] as const) {
      const cheek = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 14, 14),
        new THREE.MeshBasicMaterial({ color: blushHex, transparent: true, opacity: 0.52 }),
      );
      cheek.scale.set(1.3, 0.72, 0.4);
      cheek.position.set(side * 0.29, -0.06, 0.37);
      headGroup.add(cheek);

      if (isCat) {
        // Râu mèo trắng xinh hai bên má
        for (const row of [-0.02, 0.03]) {
          const whisker = new THREE.Mesh(
            new THREE.CylinderGeometry(0.007, 0.007, 0.19, 8),
            clayMat(0xffffff),
          );
          whisker.rotation.z = Math.PI / 2 + side * row * 3;
          whisker.position.set(side * 0.42, -0.05 + row, 0.36);
          headGroup.add(whisker);
        }
      }
    }

    // Đôi Tai Cử Động Linh Hoạt (Tai Mèo Nhọn / Tai Corgi Vểnh / Tai Poodle Cụp Bông Xù)
    const leftEarGroup = new THREE.Group();
    const rightEarGroup = new THREE.Group();
    headGroup.add(leftEarGroup, rightEarGroup);

    if (isCat || isCorgi) {
      leftEarGroup.position.set(-0.28, 0.34, 0.02);
      rightEarGroup.position.set(0.28, 0.34, 0.02);
      const earScale = isCorgi ? 1.25 : 1.0;
      for (const [grp, side] of [
        [leftEarGroup, -1],
        [rightEarGroup, 1],
      ] as const) {
        const outerCone = new THREE.Mesh(
          new THREE.ConeGeometry(0.16 * earScale, 0.32 * earScale, 20),
          clayMat(primaryFurHex),
        );
        outerCone.rotation.z = -side * 0.34;
        const innerCone = new THREE.Mesh(
          new THREE.ConeGeometry(0.095 * earScale, 0.21 * earScale, 16),
          clayMat(0xffb5b5),
        );
        innerCone.rotation.z = -side * 0.34;
        innerCone.position.set(0, -0.01, 0.045);
        grp.add(outerCone, innerCone);
      }
    } else {
      // Tai cụp Poodle bông xù hai bên
      leftEarGroup.position.set(-0.42, 0.12, 0.02);
      rightEarGroup.position.set(0.42, 0.12, 0.02);
      for (const [grp, side] of [
        [leftEarGroup, -1],
        [rightEarGroup, 1],
      ] as const) {
        const floppy = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 20, 20),
          clayMat(0xe5b186),
        );
        floppy.scale.set(0.72, 1.55, 0.88);
        floppy.position.set(side * 0.05, -0.16, 0);
        floppy.rotation.z = -side * 0.22;
        grp.add(floppy);
      }
    }

    // ------------------------------------------------------------------------
    // ĐỘI PHỤ KIỆN 3D THẬT LÊN ĐẦU / CỔ BÉ (VƯƠNG MIỆN VIP / NƠ HỒNG / HUY HIỆU)
    // ------------------------------------------------------------------------
    const frameUpper = (equippedFrameCode || '').toUpperCase();
    if (frameUpper.includes('CROWN') || frameUpper.includes('ROYAL')) {
      const crownGroup = new THREE.Group();
      crownGroup.position.set(0, 0.51, 0.06);
      const crownBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.14, 0.11, 20),
        clayMat(0xffc857, 0.25, 0.25),
      );
      crownGroup.add(crownBase);
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const pearl = new THREE.Mesh(
          new THREE.SphereGeometry(0.036, 12, 12),
          clayMat(i === 0 ? 0x5ec2b7 : 0xffe082, 0.2, 0.2),
        );
        pearl.position.set(Math.cos(ang) * 0.15, 0.08, Math.sin(ang) * 0.15);
        crownGroup.add(pearl);
      }
      headGroup.add(crownGroup);
    } else if (frameUpper.includes('RIBBON') || frameUpper.includes('PINK')) {
      const bowGroup = new THREE.Group();
      bowGroup.position.set(0.24, 0.42, 0.15);
      bowGroup.rotation.z = -0.28;
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 14), clayMat(0xff6b6b, 0.3));
      const leftWing = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.15, 14), clayMat(0xff8a7a, 0.3));
      leftWing.rotation.z = -Math.PI / 2;
      leftWing.position.x = -0.08;
      const rightWing = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.15, 14), clayMat(0xff8a7a, 0.3));
      rightWing.rotation.z = Math.PI / 2;
      rightWing.position.x = 0.08;
      bowGroup.add(knot, leftWing, rightWing);
      headGroup.add(bowGroup);
    }

    // Vòng cổ Pastel xinh xắn kèm Chuông vàng 3D
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.29, 0.034, 12, 32),
      clayMat(isCat ? 0xb892ff : 0xff8a7a, 0.32),
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.31, 0.04);
    bodyGroup.add(collar);

    const goldenBell = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 16, 16),
      clayMat(0xffc857, 0.2, 0.35),
    );
    goldenBell.position.set(0, 0.28, 0.34);
    bodyGroup.add(goldenBell);

    // ------------------------------------------------------------------------
    // HỆ HẠT 3D: TIM BAY LƠ LỬNG, BỌT XÀ PHÒNG 3D & ĐỒ ĂN / BÓNG LEN NÉM VÀO
    // ------------------------------------------------------------------------
    const particles: FloatingParticle3D[] = [];
    const projectiles: ThrownProjectile3D[] = [];

    const spawnHeartParticle = (colorHex = 0xff6b81) => {
      const heartMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.062, 12, 12),
        clayMat(colorHex, 0.25),
      );
      heartMesh.scale.set(1.15, 1.0, 0.65);
      heartMesh.position.set(
        (Math.random() - 0.5) * 0.7,
        0.55 + Math.random() * 0.25,
        0.25 + (Math.random() - 0.5) * 0.3,
      );
      scene.add(heartMesh);
      particles.push({
        mesh: heartMesh,
        vx: (Math.random() - 0.5) * 0.35,
        vy: 0.65 + Math.random() * 0.35,
        vz: (Math.random() - 0.5) * 0.2,
        life: 0,
        maxLife: 1.35,
      });
    };

    const spawnFoamBubbleOnPet = () => {
      if (bathFoamBubbles.length > 46) return;
      const r = 0.055 + Math.random() * 0.065;
      const bubble = new THREE.Mesh(
        new THREE.SphereGeometry(r, 14, 14),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.14,
          metalness: 0.08,
          transparent: true,
          opacity: 0.92,
        }),
      );
      const theta = Math.random() * Math.PI * 2;
      const yBand = -0.05 + Math.random() * 0.85;
      const rad = yBand > 0.35 ? 0.43 : 0.41;
      bubble.position.set(Math.cos(theta) * rad, yBand, Math.sin(theta) * rad);
      bodyGroup.add(bubble);
      bathFoamBubbles.push(bubble);
    };

    if (mode === 'SPA_BATH') {
      for (let i = 0; i < 14; i++) spawnFoamBubbleOnPet();
    }

    const buildProjectileMesh = (kind: 'BONE' | 'SALMON' | 'YARN'): THREE.Group => {
      const g = new THREE.Group();
      if (kind === 'BONE') {
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.038, 0.038, 0.22, 12),
          clayMat(0xffcf6b, 0.35),
        );
        shaft.rotation.z = Math.PI / 2;
        g.add(shaft);
        for (const sx of [-0.11, 0.11]) {
          for (const sy of [-0.03, 0.03]) {
            const knob = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), clayMat(0xffcf6b, 0.35));
            knob.position.set(sx, sy, 0);
            g.add(knob);
          }
        }
      } else if (kind === 'SALMON') {
        const fillet = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.13), clayMat(0xff7f6e, 0.3));
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.225, 0.025, 0.135), clayMat(0xfff5ee, 0.3));
        g.add(fillet, stripe);
      } else {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 18), clayMat(0xb892ff, 0.38));
        g.add(ball);
      }
      return g;
    };

    // ------------------------------------------------------------------------
    // VÒNG LẶP HOẠT HỌA VẬT LÝ 60FPS
    // ------------------------------------------------------------------------
    let lastTime = Date.now();
    let elapsed = 0;

    const animate = () => {
      rafRef.current = requestAnimationFrame(animate);
      const now = Date.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const sim = simRef.current;

      // Xử lý hàng đợi sự kiện từ UI/Cử chỉ
      while (sim.pendingHeartBurst > 0) {
        spawnHeartParticle(sim.dryerSparkleTimer > 0 ? 0xffc857 : 0xff6b81);
        sim.pendingHeartBurst -= 1;
      }
      while (sim.pendingFoamBurst > 0) {
        spawnFoamBubbleOnPet();
        sim.pendingFoamBurst -= 1;
      }
      if (sim.pendingRinseClear) {
        sim.pendingRinseClear = false;
        while (bathFoamBubbles.length > 0) {
          const b = bathFoamBubbles.pop();
          if (b) bodyGroup.remove(b);
        }
        // Tia nước xanh mát rửa trôi
        for (let i = 0; i < 10; i++) spawnHeartParticle(0x5ec2b7);
      }
      if (sim.pendingProjectile) {
        const kind = sim.pendingProjectile;
        sim.pendingProjectile = null;
        const projMesh = buildProjectileMesh(kind);
        const startPos = new THREE.Vector3((Math.random() - 0.5) * 0.5, -0.4, 2.2);
        const targetPos = new THREE.Vector3(0, 0.42, 0.45);
        projMesh.position.copy(startPos);
        scene.add(projMesh);
        projectiles.push({ mesh: projMesh, kind, progress: 0, startPos, targetPos });
      }

      // Giảm dần các bộ đếm thời gian cảm xúc
      if (sim.excitementTimer > 0) sim.excitementTimer = Math.max(0, sim.excitementTimer - dt);
      if (sim.headPatTimer > 0) sim.headPatTimer = Math.max(0, sim.headPatTimer - dt);
      if (sim.highFiveTimer > 0) sim.highFiveTimer = Math.max(0, sim.highFiveTimer - dt);
      if (sim.chewingTimer > 0) sim.chewingTimer = Math.max(0, sim.chewingTimer - dt);
      if (sim.shakeRushTimer > 0) sim.shakeRushTimer = Math.max(0, sim.shakeRushTimer - dt);
      if (sim.dryerSparkleTimer > 0) {
        sim.dryerSparkleTimer = Math.max(0, sim.dryerSparkleTimer - dt);
        if (Math.random() < 0.25) spawnHeartParticle(0xffc857);
      }

      // Nội suy mượt góc xoay 360° & Pinch-Zoom
      sim.currentYaw += (sim.targetYaw - sim.currentYaw) * Math.min(1, dt * 10);
      sim.currentZoom += (sim.targetZoom - sim.currentZoom) * Math.min(1, dt * 9);
      stageGroup.rotation.y = sim.currentYaw;
      camera.position.z = sim.currentZoom;

      // Chuyển động thở tự nhiên + vẫy đuôi
      const breath = Math.sin(elapsed * (sleepingNight ? 2.0 : 3.4));
      const wagSpeed = sim.excitementTimer > 0 || sim.isBellyRubbing ? 18 : 7.5;
      tailGroup.rotation.z = Math.sin(elapsed * wagSpeed) * 0.42;

      if (rubberDuckGroup) {
        rubberDuckGroup.position.y = -0.04 + Math.sin(elapsed * 3.2) * 0.025;
        rubberDuckGroup.rotation.z = Math.sin(elapsed * 2.4) * 0.1;
      }

      // 1) NHẤN GIỮ GÃI BỤNG -> Lật ngửa phơi bụng hồng + 4 chân đạp xe đáng yêu!
      const targetBodyPitch = sim.isBellyRubbing ? -1.18 : sleepingNight ? 0.25 : 0;
      bodyGroup.rotation.x += (targetBodyPitch - bodyGroup.rotation.x) * Math.min(1, dt * 8);

      // 2) LẮC MÁY / DOUBLE-TAP HIGH-FIVE -> Nhào sát lại gần màn hình!
      const targetRushZ =
        sim.highFiveTimer > 0 ? 0.58 : sim.shakeRushTimer > 0 ? 0.48 : 0;
      const targetJumpY =
        (mode === 'SPA_BATH' ? -0.14 : -0.32) +
        (sim.isBellyRubbing ? 0.14 : 0) +
        (sim.excitementTimer > 0 ? Math.abs(Math.sin(elapsed * 11)) * 0.12 : breath * 0.018);

      petPivot.position.z += (targetRushZ - petPivot.position.z) * Math.min(1, dt * 8);
      petPivot.position.y += (targetJumpY - petPivot.position.y) * Math.min(1, dt * 10);

      // 3) NGHIÊNG MÁY GYROSCOPE + XOA ĐẦU -> Đầu & Mắt nghiêng nhìn theo, nhắm mắt cười khi xoa đầu!
      const headTiltZ =
        sim.gyroTiltY * 0.65 +
        (sim.headPatTimer > 0 ? Math.sin(elapsed * 12) * 0.14 : Math.sin(elapsed * 1.6) * 0.05);
      const headTiltX =
        sim.gyroTiltX * 0.45 + (sim.headPatTimer > 0 ? 0.16 : 0);

      headGroup.rotation.z += (headTiltZ - headGroup.rotation.z) * Math.min(1, dt * 9);
      headGroup.rotation.x += (headTiltX - headGroup.rotation.x) * Math.min(1, dt * 9);

      // Nháy mắt tự nhiên & Nhắm mắt tít khi được xoa đầu / gãi bụng / ngủ đêm
      const periodicBlink = Math.sin(elapsed * 1.7) > 0.985;
      const happySquint =
        sleepingNight || sim.headPatTimer > 0 || sim.isBellyRubbing || periodicBlink;
      const targetEyeScaleY = happySquint ? 0.16 : 1.0;
      leftEye.scale.y += (targetEyeScaleY - leftEye.scale.y) * Math.min(1, dt * 16);
      rightEye.scale.y = leftEye.scale.y;

      // Nhai nhồm nhoàm phồng má khi vừa đớp bánh thưởng!
      if (sim.chewingTimer > 0) {
        const chew = 1 + Math.sin(elapsed * 22) * 0.14;
        muzzle.scale.set(1.25 * chew, 0.85 / chew, 0.85);
      } else {
        muzzle.scale.set(1.25, 0.85, 0.85);
      }
      tongue.visible = sim.excitementTimer > 0 || sim.shakeRushTimer > 0 || sim.isBellyRubbing;

      // Tai cụp khi xoa đầu, dựng đứng khi lắc hộp hạt!
      const earDroop = sim.headPatTimer > 0 ? 0.35 : sim.shakeRushTimer > 0 ? -0.22 : 0;
      leftEarGroup.rotation.z += (earDroop - leftEarGroup.rotation.z) * Math.min(1, dt * 10);
      rightEarGroup.rotation.z += (-earDroop - rightEarGroup.rotation.z) * Math.min(1, dt * 10);

      // Cử động chân: Đập chân High-Five hoặc đạp 4 chân khi gãi bụng
      if (sim.isBellyRubbing) {
        flLeg.rotation.x = Math.sin(elapsed * 14) * 0.55 - 0.5;
        frLeg.rotation.x = -Math.sin(elapsed * 14) * 0.55 - 0.5;
        blLeg.rotation.x = Math.cos(elapsed * 14) * 0.45;
        brLeg.rotation.x = -Math.cos(elapsed * 14) * 0.45;
      } else if (sim.highFiveTimer > 0) {
        frLeg.rotation.x += (-1.85 - frLeg.rotation.x) * Math.min(1, dt * 14);
        flLeg.rotation.x *= 0.85;
      } else {
        flLeg.rotation.x *= 0.85;
        frLeg.rotation.x *= 0.85;
        blLeg.rotation.x *= 0.85;
        brLeg.rotation.x *= 0.85;
      }

      // Cập nhật đường bay Parabol của Bánh thưởng / Bóng len 3D
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.progress += dt * 1.95;
        const t = Math.min(1, p.progress);
        p.mesh.position.lerpVectors(p.startPos, p.targetPos, t);
        p.mesh.position.y += Math.sin(t * Math.PI) * 0.65;
        p.mesh.rotation.x += dt * 7;
        p.mesh.rotation.y += dt * 9;

        if (t >= 1) {
          scene.remove(p.mesh);
          projectiles.splice(i, 1);
          sim.excitementTimer = 2.2;
          sim.chewingTimer = p.kind === 'YARN' ? 0 : 2.0;
          for (let h = 0; h < 5; h++) spawnHeartParticle(0xff7b89);
        }
      }

      // Cập nhật các hạt tim / nước / sao 3D bay lên
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.mesh.rotation.y += dt * 4;
        const fade = Math.max(0, 1 - pt.life / pt.maxLife);
        pt.mesh.scale.setScalar(fade);
        if (pt.life >= pt.maxLife) {
          scene.remove(pt.mesh);
          particles.splice(i, 1);
        }
      }

      renderer.render(scene, camera);
      gl.endFrameEXP();
    };

    animate();
  };

  return (
    <View style={styles.outerCard}>
      <LinearGradient
        colors={
          mode === 'SPA_BATH'
            ? ['#E8FAF7', '#FFF9F2', '#FFEAE3']
            : ['#FFF2E9', '#FFFBF5', '#F4EEFF']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.stageCanvasWrap, { height }]}
      >
        {/* Huy hiệu thông số cảm xúc & cảm biến góc trên */}
        <View style={styles.hudTopRow} pointerEvents="none">
          <View style={styles.moodPill}>
            <PetVectorIcon
              name={species === PetSpecies.CAT ? 'cat-face' : 'dog-face'}
              size={18}
              color={PAWFECT_THEME.colors.textCocoa}
              secondaryColor={PAWFECT_THEME.colors.primaryPeachPaw}
            />
            <Text style={styles.moodPillText}>
              {petName} 3D • Hạnh phúc {moodScore}%
            </Text>
          </View>

          <View style={styles.sensorHintPill}>
            <PetVectorIcon
              name="gyro-tilt"
              size={15}
              color={PAWFECT_THEME.colors.primaryPeachHover}
            />
            <Text style={styles.sensorHintText}>
              {mode === 'SPA_BATH' ? `Bọt ${foamLevel}%` : '360° • Gyro'}
            </Text>
          </View>
        </View>

        {/* Sân khấu WebGL 3D Thời Gian Thực */}
        <View style={styles.glTouchLayer} {...panResponder.panHandlers}>
          <GLView key={glKey} style={styles.glView} onContextCreate={onContextCreate} />
        </View>

        {/* Thanh chú thích phản hồi trực tiếp khi chạm / lắc / gãi bụng */}
        <View style={styles.captionOverlay} pointerEvents="none">
          <Text style={styles.captionText} numberOfLines={1}>
            {statusCaption}
          </Text>
        </View>
      </LinearGradient>

      {/* KHAY ĐỒ TƯƠNG TÁC VẬT LÝ 3D (NÉM BÁNH / BÓNG HOẶC DỤNG CỤ TẮM SPA 3D) */}
      {mode === 'ROOM' ? (
        <View style={styles.dockRow}>
          {(
            [
              { kind: 'BONE', label: 'Búng Xương Bơ', icon: 'treat-bone' as PetIconName, bg: '#FFF5D6' },
              { kind: 'SALMON', label: 'Thưởng Cá Hồi', icon: 'treat-salmon' as PetIconName, bg: '#FFEAE5' },
              { kind: 'YARN', label: 'Ném Bóng Len', icon: 'toy-yarn' as PetIconName, bg: '#F3ECFF' },
            ] as const
          ).map((item) => (
            <Pressable
              key={item.kind}
              onPress={() => fling3DTreatOrToy(item.kind)}
              style={({ pressed }) => [
                styles.dockBtn,
                { backgroundColor: item.bg },
                pressed ? { transform: [{ scale: 0.94 }] } : null,
              ]}
            >
              <PetVectorIcon name={item.icon} size={20} />
              <Text style={styles.dockBtnText}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <View style={styles.dockRow}>
          {(
            [
              { tool: 'SPONGE', label: 'Chà Bọt Tắm', icon: 'sponge-foam' as PetIconName, bg: '#FFF5D6' },
              { tool: 'RINSE', label: 'Xả Vòi Sen', icon: 'shower-rinse' as PetIconName, bg: '#E4F7F4' },
              { tool: 'DRYER', label: 'Sấy Thơm Lấp Lánh', icon: 'hair-dryer' as PetIconName, bg: '#F3ECFF' },
            ] as const
          ).map((item) => {
            const active = activeBathTool === item.tool;
            return (
              <Pressable
                key={item.tool}
                onPress={() => selectBathAction(item.tool)}
                style={[
                  styles.dockBtn,
                  { backgroundColor: item.bg },
                  active ? styles.dockBtnActive : null,
                ]}
              >
                <PetVectorIcon name={item.icon} size={20} />
                <Text style={styles.dockBtnText}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  outerCard: {
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    shadowColor: '#C99A82',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    elevation: 7,
    gap: 8,
  },
  stageCanvasWrap: {
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  hudTopRow: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    zIndex: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  moodPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#F3E5D8',
  },
  moodPillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  sensorHintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#FFD6CE',
  },
  sensorHintText: {
    fontSize: 11,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  glTouchLayer: {
    flex: 1,
  },
  glView: {
    flex: 1,
  },
  captionOverlay: {
    position: 'absolute',
    bottom: 10,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#F3E5D8',
    alignItems: 'center',
  },
  captionText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  dockRow: {
    flexDirection: 'row',
    gap: 7,
  },
  dockBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.9)',
  },
  dockBtnActive: {
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  dockBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
});
