package com.playstationsystem.store.model;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document("products")
public class Product {
    @Id private String id;
    @Indexed(unique = true) private String slug;
    private String name;
    private String category;
    private String description;
    private String imageUrl;
    @Builder.Default private List<String> imageUrls = new ArrayList<>();
    private int mainImageIndex;
    private boolean featured;
    private boolean active;
    private Instant createdAt;
}
