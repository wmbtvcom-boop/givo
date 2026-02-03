import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, RefreshControl, ActivityIndicator, Modal, TextInput, Animated, TouchableWithoutFeedback, KeyboardAvoidingView, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';
import axios from 'axios';
import Constants from 'expo-constants';
import * as Animatable from 'react-native-animatable';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

interface Story {
  _id: string;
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

// Double Tap Heart Component - Enhanced
const DoubleTapHeart = ({ visible, onHide }: { visible: boolean; onHide: () => void }) => {
  useEffect(() => {
    if (visible) {
      setTimeout(onHide, 1500);
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <View style={styles.doubleTapContainer}>
      {/* Multiple hearts with different animations */}
      <Animatable.Text
        animation="zoomIn"
        duration={400}
        style={[styles.heartEmoji, styles.mainHeart]}
      >
        ❤️
      </Animatable.Text>
      <Animatable.Text
        animation="fadeOutUp"
        delay={100}
        duration={1000}
        style={[styles.heartEmoji, styles.floatingHeart, { left: '30%', top: '40%' }]}
      >
        💕
      </Animatable.Text>
      <Animatable.Text
        animation="fadeOutUp"
        delay={200}
        duration={1000}
        style={[styles.heartEmoji, styles.floatingHeart, { right: '30%', top: '45%' }]}
      >
        💖
      </Animatable.Text>
      <Animatable.Text
        animation="fadeOutUp"
        delay={150}
        duration={1000}
        style={[styles.heartEmoji, styles.floatingHeart, { left: '25%', top: '55%' }]}
      >
        💗
      </Animatable.Text>
      <Animatable.Text
        animation="fadeOutUp"
        delay={250}
        duration={1000}
        style={[styles.heartEmoji, styles.floatingHeart, { right: '25%', top: '50%' }]}
      >
        💓
      </Animatable.Text>
    </View>
  );
};

export default function Stories() {
  const { user, token } = useAuth();
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);
  const [commentText, setCommentText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Story[]>([]);
  const [doubleTapVisible, setDoubleTapVisible] = useState<{[key: string]: boolean}>({});
  const [showTimeDetails, setShowTimeDetails] = useState<{[key: string]: boolean}>({});
  const [showStoryMenu, setShowStoryMenu] = useState<{[key: string]: boolean}>({});
  const lastTap = useRef<{[key: string]: number}>({});
  const router = useRouter();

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
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  menuButton: {
    padding: 5,
  },
  storyMenu: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    marginHorizontal: 15,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 15,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  menuText: {
    fontSize: 15,
    color: '#333',
    fontWeight: '500',
  },
  deleteText: {
    color: '#FF3B30',
  },

    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadStories();
  };

  const handleDoubleTap = async (storyId: string) => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;

    if (lastTap.current[storyId] && now - lastTap.current[storyId] < DOUBLE_TAP_DELAY) {
      // Double tap detected!
      setDoubleTapVisible(prev => ({ ...prev, [storyId]: true }));
      await handleLike(storyId);
    }
    lastTap.current[storyId] = now;
  };

  const handleLike = async (storyId: string) => {
    if (!token) return;
    
    try {
      await axios.post(
        `${BACKEND_URL}/api/stories/${storyId}/like`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      loadStories();
    } catch (error) {
      console.error('Error liking story:', error);
    }
  };

  const openCommentModal = (story: Story) => {
    setSelectedStory(story);
    setShowCommentModal(true);
  };

  const submitComment = async () => {
    if (!token || !selectedStory || !commentText.trim()) return;
    
    try {
      await axios.post(
        `${BACKEND_URL}/api/stories/${selectedStory._id}/comment`,
        { text: commentText },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCommentText('');
      setShowCommentModal(false);
      loadStories();
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.trim()) {
      const filtered = stories.filter(s => 
        s.username.toLowerCase().includes(query.toLowerCase()) ||
        s.comment?.toLowerCase().includes(query.toLowerCase())
      );
      setSearchResults(filtered);
    } else {
      setSearchResults(stories);
    }
  };

  const displayStories = showSearchModal && searchQuery ? searchResults : stories;

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#8A2BE2', '#4169E1']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Hikayeler</Text>
        <TouchableOpacity style={styles.searchButton} onPress={() => setShowSearchModal(true)}>
          <Ionicons name="search" size={24} color="#FFF" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#8A2BE2" />
        }
      >
        {/* Welcome Message */}
        {!showSearchModal && (
          <View style={styles.welcomeCard}>
            <Text style={styles.welcomeText}>
              Hoş geldin{user ? `, ${user.username}` : ''}!
            </Text>
            <Text style={styles.welcomeSubtext}>
              {stories.length > 0 
                ? `${stories.length} hikaye bulundu` 
                : 'Henüz hikaye yok, ilk sen paylaş!'}
            </Text>
          </View>
        )}

        {/* Stories List */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#8A2BE2" />
          </View>
        ) : displayStories.length > 0 ? (
          displayStories.map((story) => (
            <View key={story._id} style={styles.storyCard}>
              {/* Story Header */}
              <View style={styles.storyHeader}>
                <TouchableOpacity 
                  style={styles.userInfo}
                  onPress={() => {
                    // Navigate to user profile
                    // For now just show alert, later implement profile screen
                    alert(`Profil: @${story.username}`);
                  }}
                >
                  <View style={styles.avatar}>
                    <Ionicons name="person" size={20} color="#8A2BE2" />
                  </View>
                  <Text style={styles.username}>@{story.username}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowTimeDetails(prev => ({ ...prev, [story._id]: !prev[story._id] }))}>
                  <Text style={styles.timestamp}>
                    {showTimeDetails[story._id] 
                      ? new Date(story.created_at).toLocaleString('tr-TR')
                      : new Date(story.created_at).toLocaleDateString('tr-TR')}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Media Preview with Double Tap */}
              <TouchableWithoutFeedback onPress={() => handleDoubleTap(story._id)}>
                <View style={styles.mediaContainer}>
                  <Image 
                    source={{ uri: story.media_uri }} 
                    style={styles.mediaImage}
                    resizeMode="cover"
                  />
                  {story.media_type === 'video' && (
                    <View style={styles.videoOverlay}>
                      <Ionicons name="play-circle" size={50} color="rgba(255,255,255,0.8)" />
                    </View>
                  )}
                  <DoubleTapHeart 
                    visible={doubleTapVisible[story._id] || false}
                    onHide={() => setDoubleTapVisible(prev => ({ ...prev, [story._id]: false }))}
                  />
                </View>
              </TouchableWithoutFeedback>

              {/* Story Info */}
              {story.comment && (
                <Text style={styles.storyComment}>{story.comment}</Text>
              )}

              {/* Action Buttons */}
              <View style={styles.actions}>
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => handleLike(story._id)}
                >
                  <Ionicons 
                    name={story.likes.some(id => id === user?.email) ? 'heart' : 'heart-outline'} 
                    size={24} 
                    color={story.likes.some(id => id === user?.email) ? '#FF3B30' : '#333'} 
                  />
                  <Text style={styles.actionText}>{story.likes.length}</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={() => openCommentModal(story)}
                >
                  <Ionicons name="chatbubble-outline" size={22} color="#333" />
                  <Text style={styles.actionText}>{story.comments.length}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionButton}>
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
          <View style={styles.placeholderContainer}>
            <Ionicons name="sparkles-outline" size={80} color="#8A2BE2" />
            <Text style={styles.placeholderText}>
              {showSearchModal && searchQuery ? 'Sonuç Bulunamadı' : 'Henüz Hikaye Yok'}
            </Text>
            <Text style={styles.placeholderSubtext}>
              {showSearchModal && searchQuery 
                ? 'Farklı bir arama deneyin' 
                : 'Camera sekmesinden ilk hikayeni paylaş!'}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Comment Modal */}
      <Modal
        visible={showCommentModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCommentModal(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalContainer}
        >
          <TouchableWithoutFeedback onPress={() => setShowCommentModal(false)}>
            <View style={styles.modalOverlay} />
          </TouchableWithoutFeedback>
          
          <View style={styles.commentModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Yorum Ekle</Text>
              <TouchableOpacity onPress={() => setShowCommentModal(false)}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>

            {/* Existing Comments */}
            <ScrollView style={styles.commentsList}>
              {selectedStory?.comments.map((comment, index) => (
                <View key={index} style={styles.commentItem}>
                  <Text style={styles.commentUser}>@{comment.username}</Text>
                  <Text style={styles.commentText}>{comment.text}</Text>
                </View>
              ))}
            </ScrollView>

            {/* New Comment Input */}
            <View style={styles.commentInputContainer}>
              <TextInput
                style={styles.commentInput}
                placeholder="Yorumunuzu yazın..."
                value={commentText}
                onChangeText={setCommentText}
                multiline
                placeholderTextColor="#999"
              />
              <TouchableOpacity style={styles.sendButton} onPress={submitComment}>
                <Ionicons name="send" size={24} color="#8A2BE2" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Search Modal */}
      <Modal
        visible={showSearchModal}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowSearchModal(false)}
      >
        <View style={styles.searchModalContainer}>
          <LinearGradient
            colors={['#8A2BE2', '#4169E1']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.searchHeader}
          >
            <TouchableOpacity onPress={() => setShowSearchModal(false)}>
              <Ionicons name="arrow-back" size={28} color="#FFF" />
            </TouchableOpacity>
            <View style={styles.searchInputContainer}>
              <Ionicons name="search" size={20} color="#FFF" />
              <TextInput
                style={styles.searchInput}
                placeholder="Kullanıcı veya hikaye ara..."
                value={searchQuery}
                onChangeText={handleSearch}
                placeholderTextColor="rgba(255,255,255,0.7)"
                autoFocus
              />
            </View>
          </LinearGradient>

          <ScrollView style={styles.searchResults}>
            {searchResults.length > 0 ? (
              searchResults.map((story) => (
                <TouchableOpacity 
                  key={story._id} 
                  style={styles.searchResultItem}
                  onPress={() => {
                    setShowSearchModal(false);
                    setSearchQuery('');
                  }}
                >
                  <Image 
                    source={{ uri: story.media_uri }} 
                    style={styles.searchThumbnail}
                  />
                  <View style={styles.searchResultInfo}>
                    <Text style={styles.searchUsername}>@{story.username}</Text>
                    {story.comment && (
                      <Text style={styles.searchComment} numberOfLines={2}>
                        {story.comment}
                      </Text>
                    )}
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#999" />
                </TouchableOpacity>
              ))
            ) : searchQuery ? (
              <View style={styles.noResults}>
                <Ionicons name="search-outline" size={60} color="#CCC" />
                <Text style={styles.noResultsText}>Sonuç bulunamadı</Text>
              </View>
            ) : null}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
  },
  searchButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  welcomeCard: {
    backgroundColor: '#FFF',
    margin: 20,
    padding: 20,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  welcomeText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  welcomeSubtext: {
    fontSize: 14,
    color: '#666',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  storyCard: {
    backgroundColor: '#FFF',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  storyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  timestamp: {
    fontSize: 12,
    color: '#999',
  },
  mediaContainer: {
    width: '100%',
    height: 300,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  mediaImage: {
    width: '100%',
    height: '100%',
  },
  videoOverlay: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  doubleTapContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none',
  },
  heartEmoji: {
    fontSize: 80,
  },
  mainHeart: {
    fontSize: 120,
    position: 'absolute',
  },
  floatingHeart: {
    fontSize: 50,
    position: 'absolute',
  },
  storyComment: {
    padding: 15,
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    gap: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  actionText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  budgetBadge: {
    marginLeft: 'auto',
    backgroundColor: '#00C853',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  budgetText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  placeholderContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  placeholderText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
  },
  placeholderSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 40,
  },
  
  // Comment Modal
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  commentModalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    paddingTop: 20,
    paddingBottom: 40,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  commentsList: {
    maxHeight: 300,
    paddingHorizontal: 20,
    paddingTop: 15,
  },
  commentItem: {
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  commentUser: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8A2BE2',
    marginBottom: 5,
  },
  commentText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  commentInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 15,
    gap: 10,
  },
  commentInput: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 14,
    maxHeight: 100,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Search Modal
  searchModalContainer: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  searchHeader: {
    paddingTop: 50,
    paddingBottom: 15,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    color: '#FFF',
    fontSize: 16,
  },
  searchResults: {
    flex: 1,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    marginHorizontal: 20,
    marginTop: 15,
    padding: 12,
    borderRadius: 12,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  searchThumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#F0F0F0',
  },
  searchResultInfo: {
    flex: 1,
  },
  searchUsername: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  searchComment: {
    fontSize: 13,
    color: '#666',
  },
  noResults: {
    alignItems: 'center',
    paddingTop: 100,
  },
  noResultsText: {
    fontSize: 16,
    color: '#999',
    marginTop: 15,
  },
});
