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

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: 120}}>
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
  avatarContainer: { marginBottom: 15, position: 'relative' },
  avatar: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: '#FFF' },
  editAvatarBtn: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#8A2BE2', width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#FFF' },
  username: { fontSize: 24, fontWeight: 'bold', color: '#FFF', marginBottom: 5 },
  email: { fontSize: 14, color: '#FFF', opacity: 0.8 },
  fullName: { fontSize: 16, color: '#FFF', opacity: 0.9, marginTop: 5 },
  bio: { fontSize: 14, color: '#FFF', opacity: 0.85, marginTop: 8, textAlign: 'center', paddingHorizontal: 30 },
  editProfileBtn: { marginTop: 15, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.25)', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, gap: 6 },
  editProfileText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  
  content: { flex: 1 },
  
  // Campaign Card
  campaignCard: { margin: 20, borderRadius: 20, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 8 },
  campaignGradient: { padding: 20 },
  campaignHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 15 },
  campaignTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFF', flex: 1 },
  progressContainer: { marginVertical: 15 },
  progressBar: { height: 10, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 5, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#FFF', borderRadius: 5 },
  progressText: { fontSize: 13, color: '#FFF', marginTop: 8, fontWeight: '600' },
  campaignStats: { flexDirection: 'row', marginVertical: 15, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12, padding: 15 },
  statItem: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.3)' },
  statValue: { fontSize: 20, fontWeight: 'bold', color: '#FFF', marginBottom: 4 },
  statLabel: { fontSize: 12, color: '#FFF', opacity: 0.9 },
  campaignDescription: { fontSize: 14, color: '#FFF', opacity: 0.9, marginVertical: 10 },
  manageCampaignBtn: { marginTop: 10, backgroundColor: '#FFF', padding: 15, borderRadius: 12, alignItems: 'center' },
  manageCampaignText: { color: '#00C853', fontSize: 15, fontWeight: 'bold' },
  
  // Create Campaign
  createCampaignCard: { margin: 20, backgroundColor: '#FFF', borderRadius: 20, padding: 30, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 5 },
  createCampaignTitle: { fontSize: 20, fontWeight: 'bold', color: '#333', marginTop: 15 },
  createCampaignDesc: { fontSize: 14, color: '#666', marginTop: 8, textAlign: 'center' },
  createCampaignBtn: { marginTop: 20, backgroundColor: '#8A2BE2', paddingHorizontal: 30, paddingVertical: 12, borderRadius: 25 },
  createCampaignBtnText: { color: '#FFF', fontSize: 15, fontWeight: 'bold' },
  
  // Stats
  statsGrid: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, backgroundColor: '#FFF', borderRadius: 15, padding: 20, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 3 },
  statCardValue: { fontSize: 24, fontWeight: 'bold', color: '#333', marginTop: 8 },
  statCardLabel: { fontSize: 12, color: '#666', marginTop: 4 },
  
  section: { marginTop: 20, paddingHorizontal: 20, marginBottom: 20 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  menuItem: { backgroundColor: '#FFF', borderRadius: 10, padding: 15, flexDirection: 'row', alignItems: 'center', marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  menuText: { flex: 1, fontSize: 16, color: '#333', marginLeft: 15 },
  logoutText: { color: '#FF3B30' },
  
  // Modal
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#FFF', borderTopLeftRadius: 25, borderTopRightRadius: 25, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  modalContent: { padding: 20 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8, marginTop: 10 },
  input: { backgroundColor: '#F5F5F5', padding: 15, borderRadius: 12, fontSize: 15, marginBottom: 15, color: '#333' },
  textArea: { height: 100, textAlignVertical: 'top' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, borderTopWidth: 1, borderTopColor: '#F0F0F0', marginTop: 10 },
  switchLabel: { fontSize: 16, fontWeight: '600', color: '#333' },
  saveBtn: { backgroundColor: '#8A2BE2', padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 20 },
  saveBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
});
