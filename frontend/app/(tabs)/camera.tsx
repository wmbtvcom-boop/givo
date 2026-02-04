import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Animated, ScrollView, TextInput, Image, Dimensions } from 'react-native';
import { CameraView, CameraType, FlashMode, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';
import axios from 'axios';
import Constants from 'expo-constants';
import { Video } from 'expo-av';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function Camera() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<FlashMode>('off');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [zoom, setZoom] = useState<number>(0.2);
  const [capturedMedia, setCapturedMedia] = useState<{uri: string, type: 'photo' | 'video'}[] | null>(null);
  const [nightMode, setNightMode] = useState(false);
  const [hdMode, setHdMode] = useState(true);
  
  const cameraRef = useRef<any>(null);
  const recordingTimerRef = useRef<any>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const startYRef = useRef(0);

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

  if (!cameraPermission || !micPermission) {
    return <View style={styles.container} />;
  }

  if (!cameraPermission.granted || !micPermission.granted) {
    return (
      <View style={styles.container}>
        <View style={styles.permissionContainer}>
          <Ionicons name="camera-outline" size={80} color="#00FF88" />
          <Text style={styles.permissionText}>Kamera ve Mikrofon İzni Gerekli</Text>
          <TouchableOpacity 
            onPress={() => {
              requestCameraPermission();
              requestMicPermission();
            }} 
            style={styles.permissionButton}
          >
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
      const newFlash = current === 'off' ? 'on' : 'off';
      Alert.alert('Flash', `Flash ${newFlash === 'on' ? 'açıldı' : 'kapandı'}`);
      return newFlash;
    });
  };

  const toggleNightMode = () => {
    setNightMode(!nightMode);
    Alert.alert('Night Mode', nightMode ? 'Night mode kapatıldı' : 'Night mode açıldı');
  };

  const toggleHD = () => {
    setHdMode(!hdMode);
    Alert.alert('HD', hdMode ? 'HD kapatıldı' : 'HD açıldı');
  };

  const handleEffects = () => {
    Alert.alert('Effects', 'Efektler menüsü açıldı! (Geliştirme aşamasında)');
  };

  const handleMusic = () => {
    Alert.alert('Music', 'Müzik kütüphanesi açıldı! (Geliştirme aşamasında)');
  };

  const openGallery = async () => {
    // Request media library permission
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('İzin Gerekli', 'Galeri erişimi için izin gerekli');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsEditing: false,
      allowsMultipleSelection: true,
      selectionLimit: 5,
      quality: 1,
    });

    if (!result.canceled && result.assets) {
      const media = result.assets.map(asset => ({
        uri: asset.uri,
        type: asset.type === 'video' ? 'video' as const : 'photo' as const
      }));
      setCapturedMedia(media);
    }
  };

  const takePicture = async () => {
    if (cameraRef.current && !isRecording) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: hdMode ? 1 : 0.8,
          base64: false,
        });
        setCapturedMedia([{ uri: photo.uri, type: 'photo' }]);
      } catch (error) {
        Alert.alert('Hata', 'Fotoğraf çekilemedi');
      }
    }
  };

  const startRecording = async () => {
    if (cameraRef.current && !isRecording) {
      // Check microphone permission
      if (!micPermission?.granted) {
        const result = await requestMicPermission();
        if (!result.granted) {
          Alert.alert('İzin Gerekli', 'Video kaydetmek için mikrofon izni gerekli');
          return;
        }
      }

      try {
        setIsRecording(true);
        setRecordingTime(0);
        
        Animated.timing(progressAnim, {
          toValue: 1,
          duration: 30000,
          useNativeDriver: false,
        }).start();

        recordingTimerRef.current = setInterval(() => {
          setRecordingTime(prev => {
            if (prev >= 30) {
              stopRecording();
              return 30;
            }
            return prev + 0.1;
          });
        }, 100);

        const video = await cameraRef.current.recordAsync({
          maxDuration: 30,
        });
        
        if (video) {
          setCapturedMedia({ uri: video.uri, type: 'video' });
        }
      } catch (error) {
        console.error('Video recording error:', error);
        Alert.alert('Hata', 'Video kaydedilemedi. Mikrofon iznini kontrol edin.');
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

  const handleTouchMove = (evt: any) => {
    // Zoom during recording disabled to prevent errors
    // User should set zoom before starting recording
  };

  const setZoomLevel = (level: number) => {
    setZoom(level);
  };

  if (!user) {
    return null;
  }

  // Post-recording screen
  if (capturedMedia) {
    return (
      <PostRecordingScreen 
        media={capturedMedia} 
        onDiscard={() => setCapturedMedia(null)}
      />
    );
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
        zoom={zoom}
      >
        {/* Close Button */}
        <TouchableOpacity style={styles.closeButton} onPress={() => router.push('/(tabs)/stories')}>
          <Ionicons name="close" size={32} color="#FFF" />
        </TouchableOpacity>

        {/* Right Side Controls */}
        <View style={styles.rightControls}>
          <TouchableOpacity style={styles.rightButton} onPress={toggleCameraFacing}>
            <Ionicons name="camera-reverse" size={28} color="#FFF" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.rightButton} onPress={toggleFlash}>
            <Ionicons name={flash === 'off' ? 'flash-off' : 'flash'} size={28} color={flash === 'on' ? '#FFD700' : '#FFF'} />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.rightButton} onPress={handleEffects}>
            <Ionicons name="sparkles" size={28} color="#FFF" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.rightButton} onPress={handleMusic}>
            <Ionicons name="musical-notes" size={28} color="#FFF" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.rightButton} onPress={toggleHD}>
            <View style={[styles.hdBadge, hdMode && styles.hdBadgeActive]}>
              <Text style={styles.hdText}>HD</Text>
            </View>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.rightButton} onPress={toggleNightMode}>
            <Ionicons name="moon" size={28} color={nightMode ? '#FFD700' : '#FFF'} />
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

        {/* Zoom Indicator */}
        {zoom !== 0 && (
          <View style={styles.zoomIndicator}>
            <Text style={styles.zoomText}>{zoom === 0.5 ? '1' : zoom === 1 ? '2' : '0.5'}x</Text>
          </View>
        )}

        {/* Bottom Controls */}
        <View style={styles.bottomControls}>
          {/* Speed/Zoom Selector */}
          <View style={styles.speedSelector}>
            <TouchableOpacity 
              style={[styles.speedButton, zoom === 0 && styles.speedButtonActive]}
              onPress={() => setZoomLevel(0)}
            >
              <Text style={[styles.speedText, zoom === 0 && styles.speedTextActive]}>.5x</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.speedButton, zoom === 0.2 && styles.speedButtonActive]}
              onPress={() => setZoomLevel(0.2)}
            >
              <Text style={[styles.speedText, zoom === 0.2 && styles.speedTextActive]}>1x</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.speedButton, zoom === 0.5 && styles.speedButtonActive]}
              onPress={() => setZoomLevel(0.5)}
            >
              <Text style={[styles.speedText, zoom === 0.5 && styles.speedTextActive]}>2x</Text>
            </TouchableOpacity>
          </View>

          {/* Bottom Action Buttons */}
          <View style={styles.bottomActions}>
            <TouchableOpacity style={styles.memoriesButton} onPress={openGallery}>
              <Ionicons name="albums" size={28} color="#FFF" />
              <Text style={styles.memoriesText}>Memories</Text>
            </TouchableOpacity>

            {/* Capture Button */}
            <View 
              style={styles.captureContainer}
              onTouchStart={(e) => { startYRef.current = e.nativeEvent.pageY; }}
              onTouchMove={handleTouchMove}
            >
              {isRecording && (
                <Animated.View style={[styles.progressRing, { width: progressWidth }]} />
              )}
              <TouchableOpacity
                style={styles.captureButton}
                onPress={takePicture}
                onLongPress={startRecording}
                onPressOut={() => { if (isRecording) stopRecording(); }}
                delayLongPress={200}
              >
                <View style={[styles.captureButtonInner, isRecording && styles.captureButtonRecording]} />
              </TouchableOpacity>
            </View>

            {/* Empty space for symmetry */}
            <View style={styles.memoriesButton} />
          </View>
        </View>
      </CameraView>
    </View>
  );
}

// Post-Recording Screen Component
function PostRecordingScreen({ media, onDiscard }: { media: {uri: string, type: 'photo' | 'video'}[], onDiscard: () => void }) {
  const [privacy, setPrivacy] = useState<'public' | 'friends' | 'private'>('public');
  const [duration, setDuration] = useState<'24hr' | '1week' | '1month' | '1year'>('24hr');
  const [budget, setBudget] = useState('10');
  const [comment, setComment] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const { user, token } = useAuth();
  const router = useRouter();
  const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

  const handlePublish = async () => {
    if (!user || !token) {
      Alert.alert('Error', 'Login gerekli');
      return;
    }

    setPublishing(true);
    try {
      // Publish all media as a single story
      const mediaUris = media.map(m => m.uri);
      const hasVideo = media.some(m => m.type === 'video');
      const hasPhoto = media.some(m => m.type === 'photo');
      
      let mediaType = 'photo';
      if (hasVideo && hasPhoto) {
        mediaType = 'mixed';
      } else if (hasVideo) {
        mediaType = 'video';
      }
      
      await axios.post(
        `${BACKEND_URL}/api/stories`,
        {
          media_uri: mediaUris,  // Send all media URIs as array
          media_type: mediaType,
          privacy: privacy,
          duration: duration,
          budget: parseFloat(budget) || 0,
          comment: comment,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      Alert.alert('Başarılı!', `${media.length} medya ile hikaye yayınlandı!`, [
        { 
          text: 'Tamam', 
          onPress: () => {
            onDiscard();
            router.push('/(tabs)/stories');
          }
        }
      ]);
    } catch (error: any) {
      Alert.alert('Hata', error.response?.data?.detail || 'Hikaye yayınlanamadı');
    } finally {
      setPublishing(false);
    }
  };

  const handleSave = async () => {
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('İzin Gerekli', 'Medya kaydetmek için izin gerekli');
        return;
      }

      await MediaLibrary.saveToLibraryAsync(media.uri);
      Alert.alert('Başarılı', 'Medya cihazınıza kaydedildi!');
    } catch (error) {
      Alert.alert('Hata', 'Medya kaydedilemedi');
    }
  };

  const handleEditTool = (tool: string) => {
    Alert.alert(tool, `${tool} aracı aktif edildi!`);
  };

  return (
    <View style={styles.postContainer}>
      <ScrollView style={styles.postScrollView}>
        {/* Top Bar */}
        <View style={styles.postTopBar}>
          <TouchableOpacity onPress={onDiscard}>
            <Ionicons name="close" size={32} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.addSoundButton} onPress={() => handleEditTool('Add Sound')}>
            <Ionicons name="musical-note" size={20} color="#FFF" />
            <Text style={styles.addSoundText}>Add a Sound</Text>
          </TouchableOpacity>
        </View>

        {/* Preview Area with actual image/video carousel */}
        <View style={styles.previewArea}>
          <ScrollView 
            horizontal 
            pagingEnabled 
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => {
              const index = Math.floor(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
              setCurrentIndex(index);
            }}
          >
            {media.map((item, index) => (
              <View key={index} style={[styles.previewSlide, { width: SCREEN_WIDTH }]}>
                {item.type === 'video' ? (
                  <Video
                    source={{ uri: item.uri }}
                    style={styles.previewImage}
                    useNativeControls
                    resizeMode="contain"
                    isLooping
                  />
                ) : (
                  <Image 
                    source={{ uri: item.uri }} 
                    style={styles.previewImage} 
                    resizeMode="contain" 
                  />
                )}
                {item.type === 'video' && (
                  <View style={styles.videoIndicator}>
                    <Ionicons name="play-circle" size={60} color="rgba(255,255,255,0.8)" />
                  </View>
                )}
              </View>
            ))}
          </ScrollView>
          
          {/* Page Indicator */}
          {media.length > 1 && (
            <View style={styles.pageIndicator}>
              {media.map((_, index) => (
                <View 
                  key={index} 
                  style={[
                    styles.pageDot,
                    index === currentIndex && styles.pageDotActive
                  ]} 
                />
              ))}
            </View>
          )}
        </View>

        {/* Right Side Tools */}
        <View style={styles.postRightControls}>
          <TouchableOpacity style={styles.postToolButton} onPress={() => handleEditTool('Edit/Draw')}>
            <Ionicons name="brush" size={24} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.postToolButton} onPress={() => handleEditTool('Text')}>
            <Ionicons name="text" size={24} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.postToolButton} onPress={() => handleEditTool('Cut/Trim')}>
            <Ionicons name="cut" size={24} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.postToolButton} onPress={() => handleEditTool('Emoji/Sticker')}>
            <Ionicons name="happy" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Settings Section */}
        <View style={styles.settingsContainer}>
          {/* Privacy Settings */}
          <View style={styles.settingsSection}>
            <Text style={styles.sectionTitle}>Privacy</Text>
            <View style={styles.privacyButtons}>
              <TouchableOpacity 
                style={[styles.privacyButton, privacy === 'public' && styles.privacyButtonActive]}
                onPress={() => setPrivacy('public')}
              >
                <Text style={styles.privacyButtonText}>Public</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.privacyButton, privacy === 'friends' && styles.privacyButtonActive]}
                onPress={() => setPrivacy('friends')}
              >
                <Text style={styles.privacyButtonText}>Friends</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.privacyButton, privacy === 'private' && styles.privacyButtonActive]}
                onPress={() => setPrivacy('private')}
              >
                <Text style={styles.privacyButtonText}>Private</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Duration Settings */}
          <View style={styles.settingsSection}>
            <Text style={styles.sectionTitle}>Story Duration</Text>
            <View style={styles.durationButtons}>
              <TouchableOpacity 
                style={[styles.durationButton, duration === '24hr' && styles.durationButtonActive]}
                onPress={() => setDuration('24hr')}
              >
                <Text style={styles.durationButtonText}>24hr</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.durationButton, duration === '1week' && styles.durationButtonActive]}
                onPress={() => setDuration('1week')}
              >
                <Text style={styles.durationButtonText}>1 week</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.durationButton, duration === '1month' && styles.durationButtonActive]}
                onPress={() => setDuration('1month')}
              >
                <Text style={styles.durationButtonText}>1 month</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.durationButton, duration === '1year' && styles.durationButtonActive]}
                onPress={() => setDuration('1year')}
              >
                <Text style={styles.durationButtonText}>1 year</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Budget Settings */}
          <View style={styles.settingsSection}>
            <Text style={styles.sectionTitle}>Budget ($10 - $10000)</Text>
            <TextInput
              style={styles.budgetInput}
              placeholder="Enter budget"
              placeholderTextColor="#666"
              value={budget}
              onChangeText={setBudget}
              keyboardType="number-pad"
            />
          </View>

          {/* Comment Section */}
          <View style={styles.settingsSection}>
            <Text style={styles.sectionTitle}>Add Comment</Text>
            <TextInput
              style={styles.commentInput}
              placeholder="Write a comment..."
              placeholderTextColor="#666"
              value={comment}
              onChangeText={setComment}
              multiline
            />
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Ionicons name="download-outline" size={24} color="#FFF" />
              <Text style={styles.saveButtonText}>Save</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.sendButton} onPress={handlePublish} disabled={publishing}>
              <Text style={styles.sendButtonText}>{publishing ? 'Yayınlanıyor...' : 'Publish'}</Text>
              <Ionicons name="paper-plane" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  permissionContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' },
  permissionText: { fontSize: 18, color: '#FFF', marginTop: 20, marginBottom: 20 },
  permissionButton: { backgroundColor: '#00FF88', paddingHorizontal: 30, paddingVertical: 12, borderRadius: 25 },
  permissionButtonText: { color: '#000', fontSize: 16, fontWeight: '600' },
  
  // Close Button
  closeButton: { position: 'absolute', top: 50, left: 20, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0, 0, 0, 0.6)', justifyContent: 'center', alignItems: 'center', zIndex: 100 },
  
  // Right Controls
  rightControls: { position: 'absolute', right: 15, top: 100, gap: 25 },
  rightButton: { alignItems: 'center', justifyContent: 'center', width: 50, height: 50 },
  previewSlide: { width: 400, height: 400, justifyContent: 'center', alignItems: 'center' },
  pageIndicator: { position: 'absolute', bottom: 10, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  pageDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.5)' },
  pageDotActive: { backgroundColor: '#FFF', width: 24 },

  hdBadge: { backgroundColor: 'rgba(255, 255, 255, 0.3)', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  hdBadgeActive: { backgroundColor: '#FFD700' },
  hdText: { color: '#FFF', fontSize: 13, fontWeight: 'bold' },
  
  // Recording & Zoom
  recordingIndicator: { position: 'absolute', top: 60, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255, 0, 0, 0.9)', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 25 },
  recordingDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#FFF', marginRight: 10 },
  recordingText: { color: '#FFF', fontSize: 15, fontWeight: 'bold' },
  zoomIndicator: { position: 'absolute', top: 110, alignSelf: 'center', backgroundColor: 'rgba(0, 0, 0, 0.7)', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 20 },
  zoomText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  
  // Bottom Controls
  bottomControls: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingBottom: 40 },
  speedSelector: { flexDirection: 'row', justifyContent: 'center', gap: 15, marginBottom: 25 },
  speedButton: { backgroundColor: 'rgba(0, 0, 0, 0.6)', paddingHorizontal: 25, paddingVertical: 10, borderRadius: 25, minWidth: 60, alignItems: 'center' },
  speedButtonActive: { backgroundColor: '#FFD700' },
  speedText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  speedTextActive: { color: '#000' },
  
  bottomActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 30 },
  memoriesButton: { alignItems: 'center', width: 60 },
  memoriesText: { color: '#FFF', fontSize: 11, marginTop: 5, fontWeight: '600' },
  
  captureContainer: { alignItems: 'center' },
  captureButton: { width: 85, height: 85, borderRadius: 43, borderWidth: 6, borderColor: '#FFF', justifyContent: 'center', alignItems: 'center', backgroundColor: 'transparent' },
  captureButtonInner: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#FFF' },
  captureButtonRecording: { borderRadius: 12, width: 45, height: 45, backgroundColor: '#FF0000' },
  progressRing: { position: 'absolute', top: -6, left: -6, height: 97, backgroundColor: '#FF0000', borderRadius: 49, opacity: 0.4 },
  
  // Post Recording Screen
  postContainer: { flex: 1, backgroundColor: '#000' },
  postScrollView: { flex: 1 },
  postTopBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 15, backgroundColor: 'rgba(0,0,0,0.5)' },
  addSoundButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.25)', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 25 },
  addSoundText: { color: '#FFF', fontSize: 15, marginLeft: 8, fontWeight: '600' },
  
  previewArea: { height: 400, backgroundColor: '#1a1a1a', justifyContent: 'center', alignItems: 'center', marginHorizontal: 20, marginVertical: 20, borderRadius: 15, overflow: 'hidden' },
  previewImage: { width: '100%', height: '100%' },
  videoIndicator: { position: 'absolute', justifyContent: 'center', alignItems: 'center' },
  
  postRightControls: { position: 'absolute', right: 15, top: 250, gap: 20 },
  postToolButton: { width: 50, height: 50, backgroundColor: 'rgba(0, 0, 0, 0.7)', borderRadius: 25, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#FFF' },
  
  settingsContainer: { backgroundColor: '#1a1a1a', borderTopLeftRadius: 25, borderTopRightRadius: 25, paddingHorizontal: 20, paddingTop: 25, paddingBottom: 100 },
  settingsSection: { marginBottom: 25 },
  sectionTitle: { color: '#FFF', fontSize: 17, fontWeight: 'bold', marginBottom: 12 },
  
  privacyButtons: { flexDirection: 'row', gap: 10 },
  privacyButton: { flex: 1, backgroundColor: '#2a2a2a', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  privacyButtonActive: { backgroundColor: '#00FF88' },
  privacyButtonText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  
  durationButtons: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  durationButton: { backgroundColor: '#2a2a2a', paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12 },
  durationButtonActive: { backgroundColor: '#00FF88' },
  durationButtonText: { color: '#FFF', fontSize: 14, fontWeight: '700' },
  
  budgetInput: { backgroundColor: '#2a2a2a', color: '#FFF', padding: 18, borderRadius: 12, fontSize: 16, fontWeight: '500' },
  commentInput: { backgroundColor: '#2a2a2a', color: '#FFF', padding: 18, borderRadius: 12, fontSize: 15, minHeight: 100, textAlignVertical: 'top' },
  
  actionButtons: { flexDirection: 'row', gap: 12, marginTop: 25, marginBottom: 20 },
  saveButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#2a2a2a', paddingVertical: 18, borderRadius: 12, gap: 10 },
  saveButtonText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  sendButton: { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#00B4D8', paddingVertical: 18, borderRadius: 12, gap: 10 },
  sendButtonText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
});
