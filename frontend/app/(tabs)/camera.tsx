import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Animated } from 'react-native';
import { CameraView, CameraType, FlashMode, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';

export default function Camera() {
  const { user } = useAuth();
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<FlashMode>('off');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const cameraRef = useRef<any>(null);
  const recordingTimerRef = useRef<any>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!user) {
      router.push('/(auth)/login');
    }
  }, [user]);

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    };
  }, []);

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <View style={styles.permissionContainer}>
          <Ionicons name="camera-outline" size={80} color="#8A2BE2" />
          <Text style={styles.permissionText}>Kamera İzni Gerekli</Text>
          <TouchableOpacity onPress={requestPermission} style={styles.permissionButton}>
            <Text style={styles.permissionButtonText}>İzin Ver</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const toggleCameraFacing = () => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  const toggleFlash = () => {
    setFlash(current => {
      if (current === 'off') return 'on';
      if (current === 'on') return 'auto';
      return 'off';
    });
  };

  const handleEffects = () => {
    Alert.alert('Effects', 'Video efektleri yakında eklenecek!');
  };

  const takePicture = async () => {
    if (cameraRef.current && !isRecording) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
          base64: true,
        });
        Alert.alert('Başarılı', 'Fotoğraf çekildi!');
        console.log('Photo:', photo.uri);
      } catch (error) {
        Alert.alert('Hata', 'Fotoğraf çekilemedi');
      }
    }
  };

  const startRecording = async () => {
    if (cameraRef.current && !isRecording) {
      try {
        setIsRecording(true);
        setRecordingTime(0);
        
        // Progress animation
        Animated.timing(progressAnim, {
          toValue: 1,
          duration: 30000,
          useNativeDriver: false,
        }).start();

        // Start recording
        const video = cameraRef.current.recordAsync({
          maxDuration: 30,
        });

        // Timer
        recordingTimerRef.current = setInterval(() => {
          setRecordingTime(prev => {
            if (prev >= 30) {
              stopRecording();
              return 30;
            }
            return prev + 0.1;
          });
        }, 100);

        const result = await video;
        console.log('Video:', result.uri);
        Alert.alert('Başarılı', '30 saniye video kaydedildi!');
      } catch (error) {
        Alert.alert('Hata', 'Video kaydedilemedi');
        setIsRecording(false);
      }
    }
  };

  const stopRecording = () => {
    if (cameraRef.current && isRecording) {
      cameraRef.current.stopRecording();
      setIsRecording(false);
      setRecordingTime(0);
      progressAnim.setValue(0);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    }
  };

  const handleCapturePress = () => {
    if (!isRecording) {
      takePicture();
    }
  };

  const handleCaptureLongPress = () => {
    if (!isRecording) {
      startRecording();
    }
  };

  if (!user) {
    return null;
  }

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing={facing}
        flash={flash}
      >
        {/* Top Controls */}
        <View style={styles.topControls}>
          <TouchableOpacity style={styles.topButton} onPress={toggleFlash}>
            <Ionicons
              name={
                flash === 'off' ? 'flash-off' :
                flash === 'on' ? 'flash' : 'flash-outline'
              }
              size={28}
              color="#FFF"
            />
          </TouchableOpacity>

          <TouchableOpacity style={styles.topButton} onPress={handleEffects}>
            <Ionicons name="sparkles-outline" size={28} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Recording Indicator */}
        {isRecording && (
          <View style={styles.recordingIndicator}>
            <View style={styles.recordingDot} />
            <Text style={styles.recordingText}>
              {recordingTime.toFixed(1)}s / 30s
            </Text>
          </View>
        )}

        {/* Bottom Controls */}
        <View style={styles.bottomControls}>
          {/* Flip Camera Button */}
          <TouchableOpacity style={styles.sideButton} onPress={toggleCameraFacing}>
            <Ionicons name="camera-reverse" size={32} color="#FFF" />
          </TouchableOpacity>

          {/* Capture Button Container */}
          <View style={styles.captureContainer}>
            {isRecording && (
              <Animated.View
                style={[
                  styles.progressRing,
                  { width: progressWidth },
                ]}
              />
            )}
            <TouchableOpacity
              style={styles.captureButton}
              onPress={handleCapturePress}
              onLongPress={handleCaptureLongPress}
              onPressOut={() => {
                if (isRecording) {
                  stopRecording();
                }
              }}
              delayLongPress={200}
            >
              <View style={[
                styles.captureButtonInner,
                isRecording && styles.captureButtonRecording
              ]} />
            </TouchableOpacity>
            <Text style={styles.captureHint}>
              {isRecording ? 'Bırak = Durdur' : 'Tıkla = Foto | Basılı Tut = Video'}
            </Text>
          </View>

          {/* Gallery Button Placeholder */}
          <TouchableOpacity style={styles.sideButton}>
            <Ionicons name="images-outline" size={32} color="#FFF" />
          </TouchableOpacity>
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  permissionText: {
    fontSize: 18,
    color: '#FFF',
    marginTop: 20,
    marginBottom: 20,
  },
  permissionButton: {
    backgroundColor: '#8A2BE2',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
  },
  permissionButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  topControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
  },
  topButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordingIndicator: {
    position: 'absolute',
    top: 120,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 0, 0, 0.8)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  recordingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFF',
    marginRight: 8,
  },
  recordingText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  bottomControls: {
    position: 'absolute',
    bottom: 140,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  sideButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureContainer: {
    alignItems: 'center',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 5,
    borderColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  captureButtonInner: {
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: '#FFF',
  },
  captureButtonRecording: {
    borderRadius: 10,
    width: 40,
    height: 40,
    backgroundColor: '#FF0000',
  },
  progressRing: {
    position: 'absolute',
    top: -5,
    left: -5,
    height: 90,
    backgroundColor: '#FF0000',
    borderRadius: 45,
    opacity: 0.3,
  },
  captureHint: {
    color: '#FFF',
    fontSize: 11,
    marginTop: 10,
    textAlign: 'center',
    maxWidth: 150,
  },
});