import { addMonths, startOfMonth, endOfMonth, isWeekend, addDays, format, differenceInMonths } from 'date-fns';
import { config } from '@config/index';

export const getStatementDate = (date: Date): Date => {
  const statementDay = config.features.statementDay;
  const statementDate = new Date(date.getFullYear(), date.getMonth(), statementDay);
  
  if (isBusinessDay(statementDate)) {
    return statementDate;
  }
  
  return getNextBusinessDay(statementDate);
};

export const getNextBusinessDay = (date: Date): Date => {
  let nextDate = new Date(date);
  
  while (!isBusinessDay(nextDate)) {
    nextDate = addDays(nextDate, 1);
  }
  
  return nextDate;
};

export const isBusinessDay = (date: Date): boolean => {
  return !isWeekend(date);
};

export const getMonthRange = (year: number, month: number): { start: Date; end: Date } => {
  const date = new Date(year, month - 1, 1);
  return {
    start: startOfMonth(date),
    end: endOfMonth(date),
  };
};

export const formatStatementDate = (date: Date): string => {
  return format(date, 'yyyy-MM-dd');
};

export const calculateMonthsBetween = (startDate: Date, endDate: Date): number => {
  return differenceInMonths(endDate, startDate);
};