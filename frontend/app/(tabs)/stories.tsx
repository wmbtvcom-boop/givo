import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, RefreshControl, ActivityIndicator, Modal, TextInput, TouchableWithoutFeedback, KeyboardAvoidingView, Platform, Alert, Clipboard } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';
import axios from 'axios';
import Constants from 'expo-constants';
import * as Animatable from 'react-native-animatable';
import { Video, ResizeMode } from 'expo-av';

// Video Player Component
const VideoPlayer = ({ uri }: { uri: string }) => {
  const video = React.useRef<any>(null);
  const [status, setStatus] = React.useState<any>({});

  return (
    <View style={{ width: '100%', height: '100%', backgroundColor: '#000' }}>
      <Video
        ref={video}
        style={{ width: '100%', height: '100%' }}
        source={{ uri }}
        useNativeControls
        resizeMode={ResizeMode.CONTAIN}
        isLooping
        onPlaybackStatusUpdate={status => setStatus(() => status)}
      />
    </View>
  );
};



const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

interface Story {
  _id: string;
  user_id: string;
  username: string;
  media_uri: string;
  media_type: string;
  comment?: string;
  budget?: number;
  likes: string[];
  comments: any[];
  donations: any[];
  created_at: string;
}

// Donate Modal Component
const DonateModal = ({ 
  visible, 
  story, 
  onClose, 
  onDonate 
}: { 
  visible: boolean; 
  story: Story | null; 
  onClose: () => void;
  onDonate: (method: string, amount: number) => void;
}) => {
  const [amount, setAmount] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);

  const paymentMethods = [
    { id: 'stripe', name: 'Stripe', icon: 'card', color: '#635BFF' },
    { id: 'paypal', name: 'PayPal', icon: 'logo-paypal', color: '#00457C' },
    { id: 'crypto', name: 'Crypto', icon: 'logo-bitcoin', color: '#F7931A' },
    { id: 'fib', name: 'FIB', icon: 'cash', color: '#00C853' },
    { id: 'korek', name: 'Korek', icon: 'wallet', color: '#FF9800' },
  ];

  const handleDonate = () => {
    if (!selectedMethod || !amount) {
      Alert.alert('Error', 'Lütfen ödeme yöntemi ve miktar seçin');
      return;
    }
    onDonate(selectedMethod, parseFloat(amount));
    setAmount('');
    setSelectedMethod(null);
  };

  return (
    <Modal visible={visible} animationType=\"slide\" transparent={true}>
      <View style={{flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end'}}>
        <View style={{backgroundColor: '#FFF', borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 20, maxHeight: '70%'}}>
          <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20}}>
            <Text style={{fontSize: 20, fontWeight: 'bold', color: '#333'}}>Bağış Yap</Text>
            <TouchableOpacity onPress={onClose}>\n              <Ionicons name=\"close\" size={28} color=\"#333\" />\n            </TouchableOpacity>\n          </View>\n\n          <Text style={{fontSize: 14, color: '#666', marginBottom: 15}}>@{story?.username} kullanıcısına bağış yapıyorsunuz</Text>\n\n          <TextInput \n            style={{backgroundColor: '#F5F5F5', padding: 15, borderRadius: 12, fontSize: 18, marginBottom: 20, fontWeight: 'bold'}}\n            placeholder=\"Miktar ($)\"\n            value={amount}\n            onChangeText={setAmount}\n            keyboardType=\"number-pad\"\n            placeholderTextColor=\"#999\"\n          />\n\n          <Text style={{fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 15}}>Ödeme Yöntemi</Text>\n          \n          {paymentMethods.map(method => (\n            <TouchableOpacity \n              key={method.id}\n              style={[{flexDirection: 'row', alignItems: 'center', backgroundColor: selectedMethod === method.id ? 'rgba(138,43,226,0.1)' : '#F5F5F5', padding: 15, borderRadius: 12, marginBottom: 10, borderWidth: 2, borderColor: selectedMethod === method.id ? '#8A2BE2' : 'transparent'}]}\n              onPress={() => setSelectedMethod(method.id)}\n            >\n              <View style={{width: 40, height: 40, borderRadius: 20, backgroundColor: method.color, justifyContent: 'center', alignItems: 'center', marginRight: 12}}>\n                <Ionicons name={method.icon as any} size={20} color=\"#FFF\" />\n              </View>\n              <Text style={{fontSize: 16, fontWeight: '600', color: '#333'}}>{method.name}</Text>\n            </TouchableOpacity>\n          ))}\n\n          <TouchableOpacity \n            style={{backgroundColor: '#8A2BE2', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 10}}\n            onPress={handleDonate}\n          >\n            <Text style={{color: '#FFF', fontSize: 16, fontWeight: 'bold'}}>Bağışı Tamamla</Text>\n          </TouchableOpacity>\n        </View>\n      </View>\n    </Modal>\n  );\n};

export default function Stories() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);
  const [commentText, setCommentText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [doubleTapVisible, setDoubleTapVisible] = useState<{[key: string]: boolean}>({});
  const [likeHearts, setLikeHearts] = useState<{[key: string]: boolean}>({});
  const [showMenu, setShowMenu] = useState<string | null>(null);
  const [showDonateModal, setShowDonateModal] = useState(false);
  const [selectedStoryForDonate, setSelectedStoryForDonate] = useState<Story | null>(null);
  const lastTap = useRef<{[key: string]: number}>({});

  useEffect(() => {
    if (user && token) {
      loadStories();
    }
  }, [user, token]);

  const loadStories = async () => {
    if (!token) return;
    
    try {
      const response = await axios.get(`${BACKEND_URL}/api/stories`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStories(response.data);
    } catch (error) {
      console.error('Error loading stories:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleDoubleTap = async (storyId: string) => {
    const now = Date.now();
    if (lastTap.current[storyId] && now - lastTap.current[storyId] < 300) {
      setDoubleTapVisible(prev => ({ ...prev, [storyId]: true }));
      setTimeout(() => setDoubleTapVisible(prev => ({ ...prev, [storyId]: false })), 1500);
      await handleLike(storyId);
    }
    lastTap.current[storyId] = now;
  };

  const handleLike = async (storyId: string, fromButton: boolean = false) => {
    if (!token) return;
    
    if (fromButton) {
      // Show like hearts animation
      setLikeHearts(prev => ({ ...prev, [storyId]: true }));
      setTimeout(() => setLikeHearts(prev => ({ ...prev, [storyId]: false })), 1500);
    }
    
    try {
      await axios.post(`${BACKEND_URL}/api/stories/${storyId}/like`, {}, 
        { headers: { Authorization: `Bearer ${token}` } });
      loadStories();
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const submitComment = async () => {
    if (!token || !selectedStory || !commentText.trim()) return;
    try {
      await axios.post(`${BACKEND_URL}/api/stories/${selectedStory._id}/comment`,
        { text: commentText },
        { headers: { Authorization: `Bearer ${token}` } });
      setCommentText('');
      setShowCommentModal(false);
      loadStories();
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleMenuAction = (action: string, story: Story) => {
    setShowMenu(null);
    switch(action) {
      case 'delete':
        Alert.alert('Delete', 'Hikaye silinecek');
        break;
      case 'copy':
        Clipboard.setString(story.media_uri);
        Alert.alert('Başarılı', 'Link kopyalandı');
        break;
      case 'report':
        Alert.alert('Report', 'Hikaye rapor edildi');
        break;
    }
  };

  const searchResults = searchQuery 
    ? stories.filter(s => s.username.toLowerCase().includes(searchQuery.toLowerCase()) || 
        s.comment?.toLowerCase().includes(searchQuery.toLowerCase()))
    : stories;

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#8A2BE2', '#4169E1']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.header}>
        <Text style={styles.headerTitle}>Hikayeler</Text>
        <TouchableOpacity onPress={() => setShowSearchModal(true)} style={styles.searchBtn}>
          <Ionicons name="search" size={24} color="#FFF" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView style={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadStories(); }} tintColor="#8A2BE2" />}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#8A2BE2" />
          </View>
        ) : stories.length > 0 ? (
          stories.map((story) => (
            <View key={story._id} style={styles.storyCard}>
              <View style={styles.storyHeader}>
                <TouchableOpacity style={styles.userInfo} onPress={() => Alert.alert('Profile', `@${story.username}`)}>
                  <View style={styles.avatar}><Ionicons name="person" size={20} color="#8A2BE2" /></View>
                  <Text style={styles.username}>@{story.username}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowMenu(showMenu === story._id ? null : story._id)}>
                  <Ionicons name="ellipsis-vertical" size={20} color="#333" />
                </TouchableOpacity>
              </View>

              {showMenu === story._id && (
                <View style={styles.menu}>
                  {story.user_id === user?.email ? (
                    <>
                      <TouchableOpacity style={styles.menuItem} onPress={() => handleMenuAction('delete', story)}>
                        <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                        <Text style={[styles.menuText, {color: '#FF3B30'}]}>Delete Photo</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.menuItem} onPress={() => handleMenuAction('copy', story)}>
                        <Ionicons name="link-outline" size={20} color="#333" />
                        <Text style={styles.menuText}>Copy Link</Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <>


      {/* Donate Modal */}
      <DonateModal 
        visible={showDonateModal}
        story={selectedStoryForDonate}
        onClose={() => setShowDonateModal(false)}
        onDonate={(method, amount) => {
          Alert.alert('Başarılı!', `$${amount} bağış yapıldı (${method})!`);
          setShowDonateModal(false);
        }}
      />

                      <TouchableOpacity style={styles.menuItem} onPress={() => handleMenuAction('copy', story)}>
                        <Ionicons name="link-outline" size={20} color="#333" />
                        <Text style={styles.menuText}>Copy Link</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.menuItem} onPress={() => handleMenuAction('report', story)}>
                        <Ionicons name="flag-outline" size={20} color="#FF3B30" />
                        <Text style={[styles.menuText, {color: '#FF3B30'}]}>Report</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              )}

              <TouchableWithoutFeedback onPress={() => handleDoubleTap(story._id)}>
                <View style={styles.mediaContainer}>
                  {story.media_type === 'video' ? (
                    <TouchableOpacity style={styles.videoContainer} onPress={() => Alert.alert('Video Player', 'Video oynatma özelliği geliştirme aşamasında')}>
                      <Image 
                        source={{ uri: Array.isArray(story.media_uri) ? story.media_uri[0] : story.media_uri }} 
                        style={styles.mediaImage} 
                        resizeMode="cover" 
                      />
                      <View style={styles.videoOverlay}>
                        <Ionicons name="play-circle" size={60} color="rgba(255,255,255,0.9)" />
                      </View>
                    </TouchableOpacity>
                  ) : (
                    <Image 
                      source={{ uri: story.media_uri }} 
                      style={styles.mediaImage} 
                      resizeMode="cover" 
                    />
                  )}
                  
                  {/* Double Tap Hearts */}
                  {doubleTapVisible[story._id] && (
                    <View style={styles.heartContainer}>
                      <Animatable.Text animation="zoomIn" duration={400} style={styles.mainHeart}>❤️</Animatable.Text>
                      <Animatable.Text animation="fadeOutUp" delay={100} duration={1000} style={[styles.smallHeart, {left: '30%', top: '40%'}]}>💕</Animatable.Text>
                      <Animatable.Text animation="fadeOutUp" delay={200} duration={1000} style={[styles.smallHeart, {right: '30%', top: '45%'}]}>💖</Animatable.Text>
                      <Animatable.Text animation="fadeOutUp" delay={150} duration={1000} style={[styles.smallHeart, {left: '25%', top: '55%'}]}>💗</Animatable.Text>
                      <Animatable.Text animation="fadeOutUp" delay={250} duration={1000} style={[styles.smallHeart, {right: '25%', top: '50%'}]}>💓</Animatable.Text>
                    </View>
                  )}
                  
                  {/* Like Button Hearts */}
                  {likeHearts[story._id] && (
                    <View style={styles.likeHeartsContainer}>
                      {Array.from({length: 10}).map((_, i) => (
                        <Animatable.Text
                          key={i}
                          animation="fadeOutUp"
                          delay={i * 50}
                          duration={1500}
                          style={[styles.likeHeart, {
                            left: `${Math.random() * 80 + 10}%`,
                            fontSize: Math.random() * 20 + 25,
                          }]}
                        >
                          {['❤️', '💕', '💖', '💗', '💓'][Math.floor(Math.random() * 5)]}
                        </Animatable.Text>
                      ))}
                    </View>
                  )}
                </View>
              </TouchableWithoutFeedback>

              {story.comment && <Text style={styles.comment}>{story.comment}</Text>}

              <View style={styles.actions}>
                <TouchableOpacity style={styles.actionBtn} onPress={() => handleLike(story._id, true)}>
                  <Ionicons name={story.likes.includes(user?.email || '') ? 'heart' : 'heart-outline'} size={24} color={story.likes.includes(user?.email || '') ? '#FF3B30' : '#333'} />
                  <Text style={styles.actionText}>{story.likes.length}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionBtn} onPress={() => { setSelectedStory(story); setShowCommentModal(true); }}>
                  <Ionicons name="chatbubble-outline" size={22} color="#333" />
                  <Text style={styles.actionText}>{story.comments.length}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn}>
                  <Ionicons name="cash-outline" size={22} color="#00C853" />
                  <Text style={styles.actionText}>Donate</Text>
                </TouchableOpacity>
                {story.budget && story.budget > 0 && (
                  <View style={styles.budgetBadge}>
                    <Text style={styles.budgetText}>${story.budget}</Text>
                  </View>
                )}
              </View>
            </View>
          ))
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="sparkles-outline" size={80} color="#8A2BE2" />
            <Text style={styles.placeholderText}>Henüz Hikaye Yok</Text>
          </View>
        )}
      </ScrollView>

      {/* Comment Modal */}
      <Modal visible={showCommentModal} animationType="slide" transparent={true}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalContainer}>
          <TouchableWithoutFeedback onPress={() => setShowCommentModal(false)}>
            <View style={styles.modalOverlay} />
          </TouchableWithoutFeedback>
          <View style={styles.commentModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Yorumlar</Text>
              <TouchableOpacity onPress={() => setShowCommentModal(false)}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.commentsList}>
              {selectedStory?.comments.map((c, i) => (
                <View key={i} style={styles.commentItem}>
                  <Text style={styles.commentUser}>@{c.username}</Text>
                  <Text style={styles.commentText}>{c.text}</Text>
                </View>
              ))}
            </ScrollView>
            <View style={styles.commentInputContainer}>
              <TextInput style={styles.commentInput} placeholder="Yorum yaz..." value={commentText} onChangeText={setCommentText} multiline placeholderTextColor="#999" />
              <TouchableOpacity onPress={submitComment} style={styles.sendBtn}>
                <Ionicons name="send" size={24} color="#8A2BE2" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Search Modal */}
      <Modal visible={showSearchModal} animationType="slide">
        <View style={styles.searchModal}>
          <LinearGradient colors={['#8A2BE2', '#4169E1']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.searchHeader}>
            <TouchableOpacity onPress={() => { setShowSearchModal(false); setSearchQuery(''); }}>
              <Ionicons name="arrow-back" size={28} color="#FFF" />
            </TouchableOpacity>
            <View style={styles.searchInputWrapper}>
              <Ionicons name="search" size={20} color="#FFF" />
              <TextInput style={styles.searchInput} placeholder="Ara..." value={searchQuery} onChangeText={setSearchQuery} placeholderTextColor="rgba(255,255,255,0.7)" autoFocus />
            </View>
          </LinearGradient>
          <ScrollView>
            {searchResults.map(s => (
              <TouchableOpacity key={s._id} style={styles.searchResult} onPress={() => { setShowSearchModal(false); setSearchQuery(''); }}>
                <Image 
                  source={{ uri: Array.isArray(s.media_uri) ? s.media_uri[0] : s.media_uri }} 
                  style={styles.searchThumb} 
                />
                <View style={{flex: 1}}>
                  <Text style={styles.searchUser}>@{s.username}</Text>
                  {s.comment && <Text style={styles.searchComment} numberOfLines={1}>{s.comment}</Text>}
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFF' },
  searchBtn: { padding: 8 },
  content: { flex: 1 },
  loadingContainer: { padding: 40, alignItems: 'center' },
  storyCard: { backgroundColor: '#FFF', marginHorizontal: 20, marginBottom: 20, borderRadius: 15, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  storyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15 },
  userInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F0F0F0', justifyContent: 'center', alignItems: 'center' },
  username: { fontSize: 16, fontWeight: '600', color: '#333' },
  menu: { backgroundColor: '#FFF', marginHorizontal: 15, marginBottom: 10, borderRadius: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 5, elevation: 3 },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  menuText: { fontSize: 15, color: '#333' },
  mediaContainer: { width: '100%', height: 300, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  mediaImage: { width: '100%', height: '100%' },
  videoOverlay: { position: 'absolute' },
  heartContainer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', pointerEvents: 'none' },
  mainHeart: { fontSize: 120 },
  smallHeart: { fontSize: 50, position: 'absolute' },
  comment: { padding: 15, fontSize: 14, color: '#333' },
  actions: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#F0F0F0', gap: 20 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionText: { fontSize: 14, color: '#666', fontWeight: '600' },
  budgetBadge: { marginLeft: 'auto', backgroundColor: '#00C853', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  budgetText: { color: '#FFF', fontSize: 12, fontWeight: 'bold' },
  placeholder: { alignItems: 'center', paddingVertical: 60 },
  placeholderText: { fontSize: 24, fontWeight: 'bold', color: '#333', marginTop: 20 },
  
  modalContainer: { flex: 1, justifyContent: 'flex-end' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  commentModal: { backgroundColor: '#FFF', borderTopLeftRadius: 25, borderTopRightRadius: 25, paddingTop: 20, paddingBottom: 40, maxHeight: '70%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  commentsList: { maxHeight: 300, paddingHorizontal: 20, paddingTop: 15 },
  commentItem: { marginBottom: 15, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  commentUser: { fontSize: 14, fontWeight: '600', color: '#8A2BE2', marginBottom: 5 },
  commentText: { fontSize: 14, color: '#333' },
  commentInputContainer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 15, gap: 10 },
  commentInput: { flex: 1, backgroundColor: '#F5F5F5', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10, fontSize: 14, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  
  searchModal: { flex: 1, backgroundColor: '#F5F5F5' },
  searchHeader: { paddingTop: 50, paddingBottom: 15, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 15 },
  searchInputWrapper: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10, gap: 10 },
  searchInput: { flex: 1, color: '#FFF', fontSize: 16 },
  searchResult: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', marginHorizontal: 20, marginTop: 15, padding: 12, borderRadius: 12, gap: 12 },
  searchThumb: { width: 60, height: 60, borderRadius: 8, backgroundColor: '#F0F0F0' },
  searchUser: { fontSize: 16, fontWeight: '600', color: '#333' },
  searchComment: { fontSize: 13, color: '#666', marginTop: 4 },
  
  videoContainer: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  likeHeartsContainer: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '100%', pointerEvents: 'none' },
  likeHeart: { position: 'absolute', bottom: 0 },
});
