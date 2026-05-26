import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { DatePipe } from '@angular/common';
import { TitleCasePipe } from '@angular/common';
import { ChangeDetectorRef } from '@angular/core';
import { SignupPayload, AuthService } from '../../services/signup';

interface Product {
  _id: string;
  title: string;
  price: {
    current: number;
    currency: string;
    beforeDiscount: number;
    discountPercentage: number;
  };
  rating: number;
  thumbnail: string;
  brand: string;
  stock: number;
  warranty: number;
  description: string;
  issueDate: string;
  images: string[];
  category: {
    id: string;
    name: string;
    image: string;
  };
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, FormsModule, CommonModule, DatePipe, TitleCasePipe],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {

  constructor(private http: HttpClient, private crd : ChangeDetectorRef,  private authService: AuthService, private router: Router) {}
  

  products: Product[] = [];
  filteredProducts: Product[] = [];
  totalPages: number[] = [];

  selectedCategory = 'all';
  selectedBrand = 'all';


  brands: string[] = [];
  activeTab: 'details' | 'reviews' = 'details';

  reviews: {
    name: string;
    rating: number;
  }[] = [];

  showReviewsModal = false;
  reviewName = '';
  reviewRating = 0;
  hoverRating = 0;
  

  minPrice: number | null = null;
  maxPrice: number | null = null;

  selectedProduct: Product | null = null;
  activeImage: string = '';

  minRating = 0;  
  
  searchQuery: string = '';
  searchResults: any[] = [];

  allProducts: Product[] = [];

  showLoginModal = false;
  showProfileModal = false;

  showRegisterModal = false;

  
  cart: { productId: string; quantity: number }[] = [];
  cartProductIds: string[] = [];




  ngOnInit(): void {
    this.http.get<any>('https://api.everrest.educata.dev/shop/products/all?page_index=1&page_size=10')
      .subscribe({
        next: (res) => {
          this.products = res.products;
          this.allProducts = res.products; 
          this.filteredProducts = res.products;
          this.brands = [...new Set(this.products.map(p => p.brand))];
          this.crd.detectChanges();
          
          // inside the subscribe next:
          const total = res.total; // e.g. 30 products
          this.totalPages = Array.from({ length: Math.ceil(total / 10) }, (_, i) => i + 1);
        },
        error: (err) => console.log(err)
      });
     const token = localStorage.getItem('token');
    if (token && !this.isTokenExpired(token)) {
      this.http.get<any>('https://api.everrest.educata.dev/shop/cart', {
        headers: { Authorization: `Bearer ${token}` }
      }).subscribe({
        next: (res) => {
          this.cartProductIds = res.products.map((p: any) => p.productId);
          this.cart = res.products.map((p: any) => ({ productId: p.productId, quantity: p.quantity }));
          this.crd.detectChanges();
        },
        error: () => {} // no cart yet, that's fine
      });
    }
  }



  searchbar() {
    if (this.searchQuery.trim() === '') {
      this.products = [...this.allProducts];
      this.applyFilters();
      return;
    }
 
    this.http.get<any>('https://api.everrest.educata.dev/shop/products/search', {
      params: {
        keywords: this.searchQuery,
        page_index: '1',
        page_size: '10'
      }
    }).subscribe({
      next: (res) => {
        this.products = res.products;
        this.applyFilters(); 
      },
      error: (err) => {
        console.error('Search failed', err);
      }
    });
  }

  get isLoggedIn(): boolean {
    return !!localStorage.getItem('token');
  }
  
  get currentUser(): any {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }
  signin(form: { email: string; password: string }): void {
    this.authService.signin(form).subscribe({
      next: (res: any) => {
        localStorage.setItem('token', res.access_token);
        this.authService.getCurrentUser(res.access_token).subscribe({
          next: (user: any) => {
            localStorage.setItem('user', JSON.stringify(user));
            this.closeLoginModal();
          }
        });
      },
      error: (err) => {
        if (err.status === 409) {
          window.alert("Please verify your email before signing in. Check your inbox!"); // ✅
        } else if (err.status === 401) {
          window.alert("Wrong email or password!");
        } else {
          console.error(err);
        }
      }
    });
  }
  openProfileModal(){
    this.showProfileModal = true;
  }

  closeProfileModal(){
    this.showProfileModal = false;
  }

  openRegisterModal(){
    this.showRegisterModal = true;
  }

  closeRegisterModal(){
    this.showRegisterModal = false;
  }

    phone = '+995'; // ✅ pre-fills the input
    
  signup(form: SignupPayload): void {
    this.authService.signup(form).subscribe({
      next: () => {
        this.authService.verifyEmail(form.email).subscribe();
        this.closeRegisterModal();
        window.alert("Registration successful! Please check your email and verify your account before logging in.");
        this.router.navigate(['/']);
      },
      error: (err) => console.error(err)
    });
  }
  
  
  onPhoneInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.value.startsWith('+995')) {
      input.value = '+995';
      this.phone = '+995';
    }
  }

  
  signout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  this.showProfileModal = false;
  }
  
  deleteAccount() {
  const token = localStorage.getItem('token');
  this.authService.delete(token!).subscribe({
    next: () => this.signout(),
    error: (err) => console.error(err)
  });
  }


  openLoginModal(){
    this.showLoginModal = true;
  }
  closeLoginModal(){
    this.showLoginModal = false;
  }

  applyFilters(): void {
    this.http.get('https://api.everrest.educata.dev/shop/products/categories').subscribe({
      next: (categories: any) => {
        this.filteredProducts = this.products.filter(product => {
          const matchesCategory = this.selectedCategory === 'all' || product.category.name === this.selectedCategory;
          const matchesBrand = this.selectedBrand === 'all' || product.brand === this.selectedBrand;
          const matchesMinPrice = this.minPrice === null || product.price.current >= this.minPrice;
          const matchesMaxPrice = this.maxPrice === null || product.price.current <= this.maxPrice;
          const matchesRating = product.rating >= this.minRating;

          return matchesCategory && matchesBrand && matchesMinPrice && matchesMaxPrice && matchesRating;
        })
      }
    })
  }


  openReviewModal(){
    this.showReviewsModal = true;
  }

  closeReviewModal(){
    this.showReviewsModal = false;
    this.reviewName = '';
    this.reviewRating = 0;
  }
  

  submitReview(): void {
    const token = localStorage.getItem('token');
    if (!token) {
      this.openLoginModal();
      return;
    }
  
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  
    this.http.post('https://api.everrest.educata.dev/shop/products/rate',
      { productId: this.selectedProduct?._id, rate: this.reviewRating },
      { headers }
    ).subscribe({
      next: (res) => {
        console.log('Review submitted:', res);
        this.closeReviewModal();
      },
      error: (err) => console.error(err)
    });
  }

  openProduct(product: Product){
    this.selectedProduct = product;
    this.activeImage = product.thumbnail;
  }

  closeProduct(){
    this.selectedProduct = null;
    this.activeImage = '';
  }
  
  loadPage(pageIndex: number): void {
    this.http.get<any>(`https://api.everrest.educata.dev/shop/products/all?page_index=${pageIndex}&page_size=10`)
      .subscribe({
        next: (res) => {
          this.products = res.products;
          this.allProducts = res.products; 
          this.filteredProducts = res.products;
          this.brands = [...new Set(this.products.map(p => p.brand))];
  
          const total = res.total;
          this.totalPages = Array.from({ length: Math.ceil(total / 10) }, (_, i) => i + 1);
  
          this.applyFilters();
        },
        error: (err) => console.log(err)
      });
  }
  
addToCart(productId: string): void {
  const token = localStorage.getItem('token');
  if (!token || this.isTokenExpired(token)) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this.openLoginModal();
    return;
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
  const cartUrl = 'https://api.everrest.educata.dev/shop/cart/product';

  // Check if product is already in cart
  const existing = this.cart.find((item: any) => item.productId === productId);
  const newQuantity = existing ? existing.quantity + 1 : 1;
  const body = { id: productId, quantity: newQuantity };

  this.http.patch(cartUrl, body, { headers }).subscribe({
    next: () => {
      if (existing) {
        existing.quantity = newQuantity; // update local quantity
      } else {
        this.cartProductIds.push(productId);
        this.cart.push({ productId, quantity: 1 } as any);
      }
    },
    error: (patchErr) => {
      if (patchErr.status === 404) {
        this.http.post(cartUrl, body, { headers }).subscribe({
          next: () => {
            this.cartProductIds.push(productId);
            this.cart.push({ productId, quantity: 1 } as any);
          },
          error: (e) => console.error('POST error:', e.error)
        });
      } else if (patchErr.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        this.openLoginModal();
      } else {
        console.error('PATCH error:', patchErr.error);
      }
    }
  });
}

  private isTokenExpired(token: string): boolean {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(base64));
      return payload.exp * 1000 < Date.now();
    } catch {
      return false;
    }
  }
}