import { Repository, Like, FindManyOptions } from 'typeorm';
import { Consumer } from '@models/Consumer';
import { SearchResult } from '@types';

export class ConsumerSearchService {
  private consumerRepository: Repository<Consumer>;

  constructor(consumerRepo: Repository<Consumer>) {
    this.consumerRepository = consumerRepo;
  }

  public async searchConsumers(firstName?: string, lastName?: string): Promise<SearchResult[]> {
    const sanitizedFirst = this.sanitizeSearchInput(firstName);
    const sanitizedLast = this.sanitizeSearchInput(lastName);
    
    if (!sanitizedFirst && !sanitizedLast) {
      return [];
    }
    
    const query = this.buildSearchQuery(sanitizedFirst, sanitizedLast);
    const consumers = await this.consumerRepository.find(query as FindManyOptions<Consumer>);
    
    return this.formatSearchResults(consumers);
  }

  private buildSearchQuery(firstName?: string, lastName?: string): object {
    const where: any = [];
    
    if (firstName && lastName) {
      where.push({ firstName: Like(`%${firstName}%`), lastName: Like(`%${lastName}%`) });
    } else if (firstName) {
      where.push({ firstName: Like(`%${firstName}%`) });
    } else if (lastName) {
      where.push({ lastName: Like(`%${lastName}%`) });
    }
    
    return { where };
  }

  private formatSearchResults(consumers: Consumer[]): SearchResult[] {
    return consumers.map(consumer => ({
      fullName: `${consumer.firstName} ${consumer.lastName}`,
      ssn: `XXX-XX-${consumer.ssn.slice(-4)}`
    }));
  }

  private sanitizeSearchInput(input: string | undefined): string | undefined {
    if (!input) return undefined;
    
    // Remove special characters that could cause SQL injection
    const sanitized = input.trim().replace(/[%_]/g, '');
    
    return sanitized.length > 0 ? sanitized : undefined;
  }
}