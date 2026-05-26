import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef } from '@angular/core';

interface CartProduct {
  productId: string;
  quantity: number;
  product: {
    _id: string;
    title: string;
    thumbnail: string;
    price: {
      current: number;
      currency: string;
    };
    stock: number;
    rating: number;
    ratings: {
      userId: string;
      value: number;
      createdAt: string;
    }[]
  };
}

@Component({
  selector: 'app-cart',
  imports: [RouterLink, CommonModule],
  templateUrl: './cart.html',
  styleUrl: './cart.css',
})
export class Cart implements OnInit {
  constructor(private http: HttpClient, private crd: ChangeDetectorRef) {}

  basket: CartProduct[] = [];
  total: number = 0;

  private get headers() {
    const token = localStorage.getItem('token');
    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  }

  ngOnInit(): void {
  const token = localStorage.getItem('token');
  if (!token) return;

  this.http
    .get<any>('https://api.everrest.educata.dev/shop/cart', {
      headers: this.headers,
    })
    .subscribe({
      next: (res) => {
        const rawItems = res.products || [];
        
        if (rawItems.length === 0) {
          this.basket = [];
          return;
        }

        let loaded = 0;
        rawItems.forEach((item: any) => {
          this.http
            .get<any>(`https://api.everrest.educata.dev/shop/products/id/${item.productId}`)
            .subscribe({
              next: (product) => {
                console.log('full product:', JSON.stringify(product));
                this.basket.push({ productId: item.productId, quantity: item.quantity, product });
                loaded++;
                if (loaded === rawItems.length) {
                  this.calculateTotal();
                  this.crd.detectChanges();
                }
              },
              error: () => {
                loaded++;
                if (loaded === rawItems.length) {
                  this.calculateTotal();
                  this.crd.detectChanges();
                }
              }
            });
        });
      },
      error: (err) => console.error('Failed to load cart:', err),
    });
  }
  

  calculateTotal(): void {
    this.total = this.basket.reduce((sum, item) => {
      if (!item.product?.price) return sum;
      return sum + item.product.price.current * item.quantity;
    }, 0);
  }

  increaseQuantity(item: CartProduct): void {
    if (item.quantity >= item.product.stock) return;

    const body = { id: item.productId, quantity: item.quantity + 1 };

    this.http
      .patch('https://api.everrest.educata.dev/shop/cart/product', body, {
        headers: this.headers,
      })
      .subscribe({
        next: () => {
          item.quantity++;
          this.calculateTotal();
          this.crd.detectChanges();
        },
        error: (err) => console.error('Failed to increase quantity:', err),
      });
  }

  decreaseQuantity(item: CartProduct): void {
    if (item.quantity <= 1) {
      this.deleteProduct(item.productId);
      return;
    }

    const body = { id: item.productId, quantity: item.quantity - 1 };

    this.http
      .patch('https://api.everrest.educata.dev/shop/cart/product', body, {
        headers: this.headers,
      })
      .subscribe({
        next: () => {
          item.quantity--;
          this.calculateTotal();
          this.crd.detectChanges();
        },
        error: (err) => console.error('Failed to decrease quantity:', err),
      });
  }

  deleteProduct(productId: string): void {
    this.http.delete(`https://api.everrest.educata.dev/shop/cart/product`,
        { headers: this.headers, 
          body: { id: productId }
        }
      )
      .subscribe({
        next: () => {
          this.basket = this.basket.filter((i) => i.productId !== productId);
          this.calculateTotal();
          this.crd.detectChanges();
        },
        error: (err) => console.error('Failed to delete product:', err),
      });
  }
}