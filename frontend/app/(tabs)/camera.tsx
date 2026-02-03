import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Animated, ScrollView } from 'react-native';
import { CameraView, CameraType, FlashMode, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';

type RecordingMode = 'photo' | 'video';

export default function Camera() {
  const { user } = useAuth();
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<FlashMode>('off');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [speed, setSpeed] = useState<number>(1);
  const [capturedMedia, setCapturedMedia] = useState<{uri: string, type: 'photo' | 'video'} | null>(null);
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
          <Ionicons name="camera-outline" size={80} color="#00FF88" />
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
      return 'off';
    });
  };

  const handleEffects = () => {
    Alert.alert('Effects', 'Video efektleri yakında eklenecek!');
  };

  const handleMusic = () => {
    Alert.alert('Music', 'Müzik ekleme yakında!');
  };

  const handleQuality = () => {
    Alert.alert('HD', 'HD video kaydı aktif');
  };

  const takePicture = async () => {
    if (cameraRef.current && !isRecording) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
          base64: false,
        });
        setCapturedMedia({ uri: photo.uri, type: 'photo' });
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
        
        setCapturedMedia({ uri: video.uri, type: 'video' });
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
      >
        {/* Top Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.topIconButton}>
            <Ionicons name="person-circle-outline" size={32} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.topIconButton}>
            <Ionicons name="search" size={28} color="#FFF" />
          </TouchableOpacity>
          <View style={{ flex: 1 }} />
          <TouchableOpacity style={styles.topIconButton}>
            <Ionicons name="notifications-outline" size={28} color="#FFF" />
            <View style={styles.badge}>
              <Text style={styles.badgeText}>5</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.topIconButton}>
            <Ionicons name="person-add-outline" size={28} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Right Side Controls */}
        <View style={styles.rightControls}>
          <TouchableOpacity style={styles.rightButton} onPress={toggleCameraFacing}>
            <Ionicons name="camera-reverse" size={26} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.rightButton} onPress={toggleFlash}>
            <Ionicons name={flash === 'off' ? 'flash-off' : 'flash'} size={26} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.rightButton} onPress={handleEffects}>
            <Ionicons name="sparkles" size={26} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.rightButton} onPress={handleMusic}>
            <Ionicons name="musical-notes" size={26} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.rightButton} onPress={handleQuality}>
            <View style={styles.hdBadge}>
              <Text style={styles.hdText}>HD</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.rightButton}>
            <Ionicons name="moon" size={26} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.rightButton}>
            <Ionicons name="chevron-down" size={26} color="#FFF" />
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
          {/* Speed Selector */}
          <View style={styles.speedSelector}>
            <TouchableOpacity 
              style={[styles.speedButton, speed === 0.5 && styles.speedButtonActive]}
              onPress={() => setSpeed(0.5)}
            >
              <Text style={[styles.speedText, speed === 0.5 && styles.speedTextActive]}>.5x</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.speedButton, speed === 1 && styles.speedButtonActive]}
              onPress={() => setSpeed(1)}
            >
              <Text style={[styles.speedText, speed === 1 && styles.speedTextActive]}>1x</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.speedButton, speed === 2 && styles.speedButtonActive]}
              onPress={() => setSpeed(2)}
            >
              <Text style={[styles.speedText, speed === 2 && styles.speedTextActive]}>2x</Text>
            </TouchableOpacity>
          </View>

          {/* Bottom Action Buttons */}
          <View style={styles.bottomActions}>
            <TouchableOpacity style={styles.memoriesButton}>
              <Ionicons name="albums" size={24} color="#FFF" />
              <Text style={styles.memoriesText}>Memories</Text>
            </TouchableOpacity>

            {/* Capture Button */}
            <View style={styles.captureContainer}>
              {isRecording && (
                <Animated.View style={[styles.progressRing, { width: progressWidth }]} />
              )}
              <TouchableOpacity
                style={styles.captureButton}
                onPress={handleCapturePress}
                onLongPress={handleCaptureLongPress}
                onPressOut={() => { if (isRecording) stopRecording(); }}
                delayLongPress={200}
              >
                <View style={[styles.captureButtonInner, isRecording && styles.captureButtonRecording]} />
              </TouchableOpacity>
            </View>

            {/* Story Circles */}
            <View style={styles.storyCircles}>
              <View style={styles.storyCircle}>
                <Ionicons name="people" size={24} color="#FFF" />
              </View>
              <View style={styles.storyCircle}>
                <Ionicons name="person" size={24} color="#FFF" />
              </View>
            </View>
          </View>
        </View>
      </CameraView>
    </View>
  );
}

// Post-Recording Screen Component
function PostRecordingScreen({ media, onDiscard }: { media: {uri: string, type: 'photo' | 'video'}, onDiscard: () => void }) {
  const [privacy, setPrivacy] = useState<'public' | 'friends' | 'private'>('public');
  const [duration, setDuration] = useState<'24hr' | '1week' | '1month' | '1year'>('24hr');
  const [budget, setBudget] = useState('10');
  const [comment, setComment] = useState('');
  const router = useRouter();

  const handlePublish = () => {
    Alert.alert('Başarılı', 'Hikaye yayınlandı!', [
      { text: 'Tamam', onPress: () => {
        onDiscard();
        router.push('/(tabs)/stories');
      }}
    ]);
  };

  return (
    <View style={styles.postContainer}>
      {/* Top Bar */}
      <View style={styles.postTopBar}>
        <TouchableOpacity onPress={onDiscard}>
          <Ionicons name="close" size={32} color="#FFF" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.addSoundButton}>
          <Ionicons name="musical-note" size={20} color="#FFF" />
          <Text style={styles.addSoundText}>Add a Sound</Text>
        </TouchableOpacity>
      </View>

      {/* Preview Area */}
      <View style={styles.previewArea}>
        <Text style={styles.previewText}>{media.type === 'photo' ? '📷 Fotoğraf' : '🎥 Video'}</Text>
      </View>

      {/* Right Side Tools */}
      <View style={styles.postRightControls}>
        <TouchableOpacity style={styles.postToolButton}>
          <Ionicons name="brush" size={24} color="#FFF" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.postToolButton}>
          <Ionicons name="text" size={24} color="#FFF" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.postToolButton}>
          <Ionicons name="cut" size={24} color="#FFF" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.postToolButton}>
          <Ionicons name="happy" size={24} color="#FFF" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.postToolButton}>
          <Ionicons name="sparkles" size={24} color="#FFF" />
        </TouchableOpacity>
      </View>

      {/* Bottom Section */}
      <ScrollView style={styles.bottomSection}>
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
          <TouchableOpacity style={styles.saveButton}>
            <Ionicons name="download-outline" size={24} color="#FFF" />
            <Text style={styles.saveButtonText}>Save</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.storyButton}>
            <Ionicons name="person-add-outline" size={24} color="#FFF" />
            <Text style={styles.storyButtonText}>Story</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.sendButton} onPress={handlePublish}>
            <Text style={styles.sendButtonText}>Confirm & Publish</Text>
            <Ionicons name="paper-plane" size={20} color="#FFF" />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

import { TextInput } from 'react-native';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  permissionContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' },
  permissionText: { fontSize: 18, color: '#FFF', marginTop: 20, marginBottom: 20 },
  permissionButton: { backgroundColor: '#00FF88', paddingHorizontal: 30, paddingVertical: 12, borderRadius: 25 },
  permissionButtonText: { color: '#000', fontSize: 16, fontWeight: '600' },
  
  // Top Bar
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, paddingTop: 50, paddingBottom: 10 },
  topIconButton: { padding: 8, marginHorizontal: 5 },
  badge: { position: 'absolute', top: 5, right: 5, backgroundColor: '#FF0000', borderRadius: 10, width: 20, height: 20, justifyContent: 'center', alignItems: 'center' },
  badgeText: { color: '#FFF', fontSize: 10, fontWeight: 'bold' },
  
  // Right Controls
  rightControls: { position: 'absolute', right: 10, top: 120, gap: 20 },
  rightButton: { alignItems: 'center', justifyContent: 'center', width: 44, height: 44 },
  hdBadge: { backgroundColor: 'rgba(255, 255, 255, 0.3)', borderRadius: 5, paddingHorizontal: 8, paddingVertical: 4 },
  hdText: { color: '#FFF', fontSize: 12, fontWeight: 'bold' },
  
  // Recording
  recordingIndicator: { position: 'absolute', top: 120, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255, 0, 0, 0.8)', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20 },
  recordingDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FFF', marginRight: 8 },
  recordingText: { color: '#FFF', fontSize: 14, fontWeight: 'bold' },
  
  // Bottom Controls
  bottomControls: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingBottom: 140 },
  speedSelector: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 20 },
  speedButton: { backgroundColor: 'rgba(0, 0, 0, 0.5)', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 20 },
  speedButtonActive: { backgroundColor: '#FFD700' },
  speedText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  speedTextActive: { color: '#000' },
  
  bottomActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 20 },
  memoriesButton: { alignItems: 'center' },
  memoriesText: { color: '#FFF', fontSize: 12, marginTop: 5 },
  
  captureContainer: { alignItems: 'center' },
  captureButton: { width: 80, height: 80, borderRadius: 40, borderWidth: 5, borderColor: '#FFF', justifyContent: 'center', alignItems: 'center' },
  captureButtonInner: { width: 65, height: 65, borderRadius: 33, backgroundColor: '#FFF' },
  captureButtonRecording: { borderRadius: 10, width: 40, height: 40, backgroundColor: '#FF0000' },
  progressRing: { position: 'absolute', top: -5, left: -5, height: 90, backgroundColor: '#FF0000', borderRadius: 45, opacity: 0.3 },
  
  storyCircles: { flexDirection: 'row', gap: 10 },
  storyCircle: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255, 255, 255, 0.3)', justifyContent: 'center', alignItems: 'center' },
  
  // Post Recording Screen
  postContainer: { flex: 1, backgroundColor: '#000' },
  postTopBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 10 },
  addSoundButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.2)', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
  addSoundText: { color: '#FFF', fontSize: 14, marginLeft: 8 },
  
  previewArea: { height: 300, backgroundColor: '#1a1a1a', justifyContent: 'center', alignItems: 'center', margin: 20, borderRadius: 10 },
  previewText: { fontSize: 24 },
  
  postRightControls: { position: 'absolute', right: 10, top: 200, gap: 20 },
  postToolButton: { width: 44, height: 44, backgroundColor: 'rgba(0, 0, 0, 0.5)', borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  
  bottomSection: { flex: 1, backgroundColor: '#1a1a1a', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 20, paddingTop: 20 },
  
  settingsSection: { marginBottom: 25 },
  sectionTitle: { color: '#FFF', fontSize: 16, fontWeight: 'bold', marginBottom: 10 },
  
  privacyButtons: { flexDirection: 'row', gap: 10 },
  privacyButton: { flex: 1, backgroundColor: '#2a2a2a', paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  privacyButtonActive: { backgroundColor: '#00FF88' },
  privacyButtonText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  
  durationButtons: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  durationButton: { backgroundColor: '#2a2a2a', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 10 },
  durationButtonActive: { backgroundColor: '#00FF88' },
  durationButtonText: { color: '#FFF', fontSize: 13, fontWeight: '600' },
  
  budgetInput: { backgroundColor: '#2a2a2a', color: '#FFF', padding: 15, borderRadius: 10, fontSize: 16 },
  commentInput: { backgroundColor: '#2a2a2a', color: '#FFF', padding: 15, borderRadius: 10, fontSize: 14, minHeight: 80, textAlignVertical: 'top' },
  
  actionButtons: { flexDirection: 'row', gap: 10, marginTop: 20, marginBottom: 40 },
  saveButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#2a2a2a', paddingVertical: 15, borderRadius: 10, gap: 8 },
  saveButtonText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  storyButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#2a2a2a', paddingVertical: 15, borderRadius: 10, gap: 8 },
  storyButtonText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  sendButton: { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#00B4D8', paddingVertical: 15, borderRadius: 10, gap: 8 },
  sendButtonText: { color: '#FFF', fontSize: 14, fontWeight: 'bold' },
});