import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, TextInput, Switch, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';
import axios from 'axios';
import Constants from 'expo-constants';
import * as Animatable from 'react-native-animatable';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function Profile() {
  const { user, logout, refreshUser } = useAuth();
  const router = useRouter();
  const [showCampaignModal, setShowCampaignModal] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Campaign State
  const [campaignTitle, setCampaignTitle] = useState('');
  const [campaignDescription, setCampaignDescription] = useState('');
  const [campaignGoal, setCampaignGoal] = useState('');
  const [campaignActive, setCampaignActive] = useState(false);
  
  // Profile Edit State
  const [editFullName, setEditFullName] = useState(user?.full_name || '');
  const [editBio, setEditBio] = useState(user?.bio || '');

  useEffect(() => {
    if (user?.has_campaign) {
      setCampaignTitle(user.campaign_title || '');
      setCampaignDescription(user.campaign_description || '');
      setCampaignGoal(user.campaign_goal?.toString() || '');
      setCampaignActive(user.campaign_active || false);
    }
  }, [user]);

  const handleLogout = () => {
    Alert.alert('Çıkış Yap', 'Çıkış yapmak istediğinizden emin misiniz?', [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Çıkış Yap',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(tabs)/stories');
        },
      },
    ]);
  };

  const handleSaveCampaign = async () => {
    if (!campaignTitle.trim() || !campaignGoal) {
      Alert.alert('Hata', 'Lütfen tüm alanları doldurun');
      return;
    }

    setLoading(true);
    try {
      // In a real app, this would be an API call
      Alert.alert('Başarılı', 'Kampanya bilgileri kaydedildi!');
      setShowCampaignModal(false);
      await refreshUser();
    } catch (error) {
      Alert.alert('Hata', 'Kampanya kaydedilemedi');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      // In a real app, this would be an API call
      Alert.alert('Başarılı', 'Profil güncellendi!');
      setShowEditProfile(false);
      await refreshUser();
    } catch (error) {
      Alert.alert('Hata', 'Profil güncellenemedi');
    } finally {
      setLoading(false);
    }
  };

  const campaignProgress = user?.campaign_goal ? (user.campaign_raised / user.campaign_goal) * 100 : 0;

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#8A2BE2', '#4169E1']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.header}>
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <LinearGradient colors={['#FFF', '#F0F0F0']} style={styles.avatar}>
              <Ionicons name="person" size={50} color="#8A2BE2" />
            </LinearGradient>
            <TouchableOpacity style={styles.editAvatarBtn}>
              <Ionicons name="camera" size={16} color="#FFF" />
            </TouchableOpacity>
          </View>
          <Text style={styles.username}>@{user?.username || 'username'}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          {user?.full_name && <Text style={styles.fullName}>{user.full_name}</Text>}
          {user?.bio && <Text style={styles.bio}>{user.bio}</Text>}
          
          <TouchableOpacity style={styles.editProfileBtn} onPress={() => setShowEditProfile(true)}>
            <Ionicons name="create-outline" size={16} color="#FFF" />
            <Text style={styles.editProfileText}>Profili Düzenle</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Campaign Card */}
        {user?.has_campaign && (
          <Animatable.View animation="fadeInUp" duration={800} style={styles.campaignCard}>
            <LinearGradient colors={['#00C853', '#00E676']} style={styles.campaignGradient}>
              <View style={styles.campaignHeader}>
                <Ionicons name="heart" size={24} color="#FFF" />
                <Text style={styles.campaignTitle}>{user.campaign_title || 'Benim Kampanyam'}</Text>
              </View>
              
              <View style={styles.progressContainer}>
                <View style={styles.progressBar}>
                  <View style={[styles.progressFill, { width: `${Math.min(campaignProgress, 100)}%` }]} />
                </View>
                <Text style={styles.progressText}>{campaignProgress.toFixed(0)}% Tamamlandı</Text>
              </View>
              
              <View style={styles.campaignStats}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>${user.campaign_raised.toFixed(2)}</Text>
                  <Text style={styles.statLabel}>Toplanan</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>${user.campaign_goal?.toFixed(2) || '0'}</Text>
                  <Text style={styles.statLabel}>Hedef</Text>
                </View>
              </View>
              
              {user.campaign_description && (
                <Text style={styles.campaignDescription}>{user.campaign_description}</Text>
              )}
              
              <TouchableOpacity style={styles.manageCampaignBtn} onPress={() => setShowCampaignModal(true)}>
                <Text style={styles.manageCampaignText}>Kampanyayı Yönet</Text>
              </TouchableOpacity>
            </LinearGradient>
          </Animatable.View>
        )}

        {!user?.has_campaign && (
          <Animatable.View animation="fadeInUp" duration={800} style={styles.createCampaignCard}>
            <Ionicons name="megaphone-outline" size={48} color="#8A2BE2" />
            <Text style={styles.createCampaignTitle}>Kampanya Oluştur</Text>
            <Text style={styles.createCampaignDesc}>Hedefleriniz için bağış kampanyası başlatın</Text>
            <TouchableOpacity style={styles.createCampaignBtn} onPress={() => setShowCampaignModal(true)}>
              <Text style={styles.createCampaignBtnText}>Kampanya Başlat</Text>
            </TouchableOpacity>
          </Animatable.View>
        )}

        {/* Stats Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>İstatistikler</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Ionicons name="images" size={28} color="#8A2BE2" />
              <Text style={styles.statCardValue}>0</Text>
              <Text style={styles.statCardLabel}>Hikayeler</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name="people" size={28} color="#00C853" />
              <Text style={styles.statCardValue}>0</Text>
              <Text style={styles.statCardLabel}>Arkadaşlar</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name="heart" size={28} color="#FF3B30" />
              <Text style={styles.statCardValue}>0</Text>
              <Text style={styles.statCardLabel}>Beğeniler</Text>
            </View>
          </View>
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ayarlar</Text>
          
          <TouchableOpacity style={styles.menuItem}>
            <Ionicons name="settings-outline" size={24} color="#333" />
            <Text style={styles.menuText}>Genel Ayarlar</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem}>
            <Ionicons name="notifications-outline" size={24} color="#333" />
            <Text style={styles.menuText}>Bildirimler</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem}>
            <Ionicons name="lock-closed-outline" size={24} color="#333" />
            <Text style={styles.menuText}>Gizlilik</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem}>
            <Ionicons name="help-circle-outline" size={24} color="#333" />
            <Text style={styles.menuText}>Yardım & Destek</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={24} color="#FF3B30" />
            <Text style={[styles.menuText, styles.logoutText]}>Çıkış Yap</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={showEditProfile} animationType="slide" transparent={true}>
        <View style={styles.modalContainer}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Profili Düzenle</Text>
              <TouchableOpacity onPress={() => setShowEditProfile(false)}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalContent}>
              <Text style={styles.inputLabel}>Ad Soyad</Text>
              <TextInput 
                style={styles.input} 
                placeholder="Ad Soyad" 
                value={editFullName} 
                onChangeText={setEditFullName}
                placeholderTextColor="#999"
              />
              
              <Text style={styles.inputLabel}>Bio</Text>
              <TextInput 
                style={[styles.input, styles.textArea]} 
                placeholder="Hakkında..." 
                value={editBio} 
                onChangeText={setEditBio}
                multiline
                numberOfLines={4}
                placeholderTextColor="#999"
              />
              
              <TouchableOpacity 
                style={styles.saveBtn} 
                onPress={handleSaveProfile}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.saveBtnText}>Kaydet</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Campaign Modal */}
      <Modal visible={showCampaignModal} animationType="slide" transparent={true}>
        <View style={styles.modalContainer}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Kampanya Yönetimi</Text>
              <TouchableOpacity onPress={() => setShowCampaignModal(false)}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalContent}>
              <Text style={styles.inputLabel}>Kampanya Başlığı</Text>
              <TextInput 
                style={styles.input} 
                placeholder="Örn: Eğitim için destek" 
                value={campaignTitle} 
                onChangeText={setCampaignTitle}
                placeholderTextColor="#999"
              />
              
              <Text style={styles.inputLabel}>Açıklama</Text>
              <TextInput 
                style={[styles.input, styles.textArea]} 
                placeholder="Kampanya detayları..." 
                value={campaignDescription} 
                onChangeText={setCampaignDescription}
                multiline
                numberOfLines={4}
                placeholderTextColor="#999"
              />
              
              <Text style={styles.inputLabel}>Hedef Tutar ($)</Text>
              <TextInput 
                style={styles.input} 
                placeholder="1000" 
                value={campaignGoal} 
                onChangeText={setCampaignGoal}
                keyboardType="number-pad"
                placeholderTextColor="#999"
              />
              
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Kampanya Aktif</Text>
                <Switch 
                  value={campaignActive}
                  onValueChange={setCampaignActive}
                  trackColor={{ false: '#D1D1D6', true: '#00C853' }}
                  thumbColor="#FFF"
                />
              </View>
              
              <TouchableOpacity 
                style={styles.saveBtn} 
                onPress={handleSaveCampaign}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.saveBtnText}>Kaydet</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { paddingTop: 50, paddingBottom: 30, paddingHorizontal: 20 },
  profileHeader: { alignItems: 'center' },
  avatarContainer: { marginBottom: 15 },
  avatar: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: '#FFF' },
  username: { fontSize: 24, fontWeight: 'bold', color: '#FFF', marginBottom: 5 },
  email: { fontSize: 14, color: '#FFF', opacity: 0.8 },
  content: { flex: 1 },
  section: { marginTop: 20, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  menuItem: { backgroundColor: '#FFF', borderRadius: 10, padding: 15, flexDirection: 'row', alignItems: 'center', marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  menuText: { flex: 1, fontSize: 16, color: '#333', marginLeft: 15 },
  logoutText: { color: '#FF3B30' },
});
