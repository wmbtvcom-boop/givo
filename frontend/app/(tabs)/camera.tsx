import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';

export default function Camera() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!user) {
      router.push('/(auth)/login');
    }
  }, [user]);

  const handleOpenCamera = () => {
    Alert.alert(
      'Camera',
      'Camera özellikleri yakında eklenecek!\n\n- Fotoğraf ve video çekimi (30 saniye)\n- Video efektleri\n- Filtreler\n- Hikaye paylaşımı'
    );
  };

  if (!user) {
    return null;
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#000', '#1a1a1a']}
        style={styles.gradient}
      >
        {/* Camera Placeholder */}
        <View style={styles.cameraPlaceholder}>
          <Ionicons name="camera-outline" size={100} color="#8A2BE2" />
          <Text style={styles.placeholderText}>Camera</Text>
          <Text style={styles.placeholderSubtext}>Snapchat benzeri kamera özellikleri</Text>
        </View>

        {/* Bottom Controls */}
        <View style={styles.controls}>
          <TouchableOpacity style={styles.controlButton}>
            <Ionicons name="flash-outline" size={30} color="#FFF" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.captureButton} onPress={handleOpenCamera}>
            <LinearGradient
              colors={['#8A2BE2', '#4169E1']}
              style={styles.captureButtonInner}
            >
              <Ionicons name="camera" size={40} color="#FFF" />
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.controlButton}>
            <Ionicons name="sync-outline" size={30} color="#FFF" />
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  cameraPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
  },
  placeholderText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
    marginTop: 20,
  },
  placeholderSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 40,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingBottom: 100,
    paddingHorizontal: 40,
  },
  controlButton: {
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    padding: 4,
    backgroundColor: '#FFF',
  },
  captureButtonInner: {
    flex: 1,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
});